import { AlertTriangle, Calendar, Lock, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useFitBroStore } from '@/core/store/useFitBroStore';
import {
  formatIndonesianDate,
  formatShortIndonesianDate,
  formatWeekRange,
  getRollingDateRange,
  isFutureLocalDate,
  isWithinEditWindow,
  parseLocalDate,
} from '@/core/utils/date';
import { ComplaintsCard } from '@/features/recovery/components/complaints-card';
import { ConsistencyCalendarModal } from '@/features/recovery/components/consistency-calendar-modal';
import {
  LogRecoveryModal,
  type RecoveryFormPayload,
} from '@/features/recovery/components/log-recovery-modal';
import { PostureChecklistCard } from '@/features/recovery/components/posture-checklist-card';
import { ReadinessHeroCard } from '@/features/recovery/components/readiness-hero-card';
import { RecoveryKpiRow } from '@/features/recovery/components/recovery-kpi-row';
import { SleepWeekCard } from '@/features/recovery/components/sleep-week-card';
import type { ComplaintEntry } from '@/features/recovery/recovery.sample';
import {
  buildReadinessSummary,
  buildRecoveryWeekEntries,
  computeRecoveryAverages,
  deriveReadinessLabel,
  detectDeloadAlert,
} from '@/features/recovery/services/recoveryStats';
import { resolveScheduleForDate } from '@/features/workout/services/weeklySchedule';
import { Tone } from '@/theme/tokens';

export default function RecoveryScreen() {
  const insets = useSafeAreaInsets();
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const todayDate = useFitBroStore((s) => s.todayDate);
  const selectedDate = useFitBroStore((s) => s.selectedDate);
  const setSelectedDate = useFitBroStore((s) => s.setSelectedDate);
  const targets = useFitBroStore((s) => s.targets);
  const dailyModules = useFitBroStore((s) => s.dailyModules);
  const recoveryLogs = useFitBroStore((s) => s.recoveryLogs);
  const workoutSchedules = useFitBroStore((s) => s.workoutSchedules);
  const weeklyTemplate = useFitBroStore((s) => s.weeklyTemplate);
  const postureRoutines = useFitBroStore((s) => s.postureRoutines);
  const postureLogs = useFitBroStore((s) => s.postureLogs);
  const complaints = useFitBroStore((s) => s.complaints);

  const saveRecoveryLog = useFitBroStore((s) => s.saveRecoveryLog);
  const toggleTodayRestFlag = useFitBroStore((s) => s.toggleTodayRestFlag);
  const togglePostureRoutine = useFitBroStore((s) => s.togglePostureRoutine);
  const savePostureComplaint = useFitBroStore((s) => s.savePostureComplaint);

  const isReadOnly =
    isFutureLocalDate(selectedDate, todayDate) || !isWithinEditWindow(selectedDate, todayDate);

  const weekDates = useMemo(() => getRollingDateRange(todayDate, 7), [todayDate]);
  const weekEntries = useMemo(
    () =>
      buildRecoveryWeekEntries({
        weekDates,
        todayDate,
        targetSleepMin: targets.targetSleepMin,
        recoveryLogs,
        workoutSchedules,
        weeklyTemplate,
      }),
    [recoveryLogs, targets.targetSleepMin, todayDate, weekDates, weeklyTemplate, workoutSchedules]
  );

  const selectedRec = useMemo(
    () =>
      recoveryLogs[selectedDate] ?? {
        sleepMinutes: null,
        sleepQuality: null,
        energy: null,
        fatigue: null,
        isRestDay: false,
        notes: null,
      },
    [recoveryLogs, selectedDate]
  );

  const averages = useMemo(() => computeRecoveryAverages(weekEntries), [weekEntries]);
  const restDaysCount = useMemo(
    () => weekEntries.filter((entry) => entry.trainingType === 'rest').length,
    [weekEntries]
  );
  const plannedRestCount = useMemo(
    () =>
      weekDates.filter(
        (d) => resolveScheduleForDate(d, workoutSchedules, weeklyTemplate)?.dayType === 'rest'
      ).length || 2,
    [weekDates, weeklyTemplate, workoutSchedules]
  );
  const deloadAlert = useMemo(
    () => detectDeloadAlert(weekEntries, targets.targetSleepMin),
    [targets.targetSleepMin, weekEntries]
  );

  const currentPosture = postureLogs[selectedDate] ?? {
    completedRoutineIds: [],
    complaintNotes: null,
  };
  const complaintItems: ComplaintEntry[] = useMemo(
    () =>
      complaints.slice(0, 5).map((c) => ({
        id: c.id,
        title: c.title,
        source: c.source,
        dateLabel: formatShortIndonesianDate(c.localDate, false),
      })),
    [complaints]
  );

  const handleSaveRecovery = (payload: RecoveryFormPayload) => {
    saveRecoveryLog(selectedDate, {
      sleepMinutes: payload.sleepMinutes,
      sleepQuality: payload.sleepQuality,
      energy: payload.energy,
      fatigue: payload.fatigue,
      isRestDay: payload.isRestDay,
      notes: payload.complaintNote || null,
    });
    setIsLogModalOpen(false);
  };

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
            <Text className="text-3xl font-bold tracking-tight text-foreground">Recovery</Text>
            <Text className="mt-1 text-sm text-muted-foreground">
              {formatIndonesianDate(parseLocalDate(selectedDate))}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buka kalender konsistensi"
            onPress={() => setIsCalendarOpen(true)}
            className="min-h-[44px] flex-row items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 active:opacity-80">
            <Calendar size={16} color={Tone.foreground} strokeWidth={2} />
            <Text className="text-xs font-semibold text-foreground">Kalender</Text>
          </Pressable>
        </View>

        {isReadOnly ? (
          <View className="mt-3 flex-row items-center gap-2 rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5">
            <Lock size={15} color={Tone.mutedForeground} strokeWidth={2} />
            <Text className="flex-1 text-xs text-muted-foreground">
              Mode Read-Only aktif untuk tanggal ini.
            </Text>
          </View>
        ) : null}

        <ReadinessHeroCard
          statusLabel={deriveReadinessLabel(
            selectedRec.sleepMinutes,
            selectedRec.fatigue,
            selectedRec.energy
          )}
          summaryText={buildReadinessSummary(selectedRec.sleepMinutes, selectedRec.fatigue)}
          sleepMinutes={selectedRec.sleepMinutes}
          fatigue={selectedRec.fatigue}
          energy={selectedRec.energy}
          footnote="Dihitung otomatis dari data kamu, bukan AI."
        />

        <SleepWeekCard
          days={weekEntries}
          weekRangeLabel={formatWeekRange(parseLocalDate(todayDate))}
        />

        <RecoveryKpiRow averages={averages} targetSleepMinutes={targets.targetSleepMin} />

        {deloadAlert?.active ? (
          <Card className="mt-4 border-primary/35 bg-primary-soft/55 p-4">
            <View className="flex-row items-start gap-3">
              <View className="mt-0.5">
                <AlertTriangle size={18} color={Tone.primaryLight} strokeWidth={2} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-semibold text-foreground">{deloadAlert.title}</Text>
                <Text className="mt-1.5 text-xs leading-5 text-muted-foreground">
                  {deloadAlert.message}
                </Text>
                <Text className="mt-2 text-xs text-muted-foreground">{deloadAlert.footnote}</Text>
              </View>
            </View>
          </Card>
        ) : null}

        <Card className="mt-4 flex-row items-center justify-between gap-3 p-4">
          <View className="flex-1">
            <Text className="text-sm font-semibold text-foreground">Hari istirahat minggu ini</Text>
            <Text className="mt-0.5 text-xs text-muted-foreground">
              {restDaysCount} dari {plannedRestCount} sesuai jadwal
            </Text>
          </View>
          {!isReadOnly ? (
            <Button
              variant={selectedRec.isRestDay ? 'secondary' : 'outline'}
              size="sm"
              label={selectedRec.isRestDay ? 'Batalkan istirahat' : 'Tandai hari ini istirahat'}
              className="rounded-xl px-3.5"
              onPress={() => toggleTodayRestFlag(selectedDate)}
            />
          ) : null}
        </Card>

        <PostureChecklistCard
          routines={postureRoutines}
          completedIds={currentPosture.completedRoutineIds}
          complaintNotes={currentPosture.complaintNotes}
          isReadOnly={isReadOnly}
          onToggleRoutine={(routineId) => togglePostureRoutine(selectedDate, routineId)}
          onSaveComplaint={(note) => savePostureComplaint(selectedDate, note)}
        />

        <ComplaintsCard items={complaintItems} />

        {!isReadOnly ? (
          <>
            <Button
              size="lg"
              className="mt-4 rounded-xl"
              accessibilityLabel="Catat recovery hari ini"
              onPress={() => setIsLogModalOpen(true)}>
              <Plus size={18} color={Tone.white} strokeWidth={2.5} />
              <Text className="text-base font-semibold text-primary-foreground">
                Catat recovery hari ini
              </Text>
            </Button>

            <Text className="mt-2.5 text-center text-xs text-muted-foreground">
              Membuka form tidur, kualitas, energi, kelelahan, dan catatan
            </Text>
          </>
        ) : null}
      </ScrollView>

      <LogRecoveryModal
        visible={isLogModalOpen}
        initialIsRestDay={selectedRec.isRestDay}
        initialSleepMinutes={selectedRec.sleepMinutes}
        initialSleepQuality={selectedRec.sleepQuality}
        initialEnergy={selectedRec.energy}
        initialFatigue={selectedRec.fatigue}
        onClose={() => setIsLogModalOpen(false)}
        onSave={handleSaveRecovery}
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
    </View>
  );
}
