import { AlertTriangle, Calendar, Lock, Plus } from 'lucide-react-native';
import { ScrollView, Text, View, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  formatIndonesianDate,
  formatShortIndonesianDate,
  formatWeekRange,
  parseLocalDate,
} from '@/core/utils/date';
import { openHealthConnectSettingsScreen } from '@/features/health/services/healthConnect';
import { ConsistencyCalendarModal } from '@/features/recovery/components/consistency-calendar-modal';
import { HealthConnectCard } from '@/features/recovery/components/health-connect-card';
import { LogRecoveryModal } from '@/features/recovery/components/log-recovery-modal';
import { RecoveryKpiRow } from '@/features/recovery/components/recovery-kpi-row';
import { RecoverySkeleton } from '@/features/recovery/components/recovery-skeleton';
import { SleepWeekCard } from '@/features/recovery/components/sleep-week-card';
import { useRecoveryScreen } from '@/features/recovery/hooks/useRecoveryScreen';
import { useFitBroStore, useStoreHydrated } from '@/core/store/useFitBroStore';
import { Tone } from '@/theme/tokens';

export default function RecoveryScreen() {
  const insets = useSafeAreaInsets();
  const hydrated = useStoreHydrated();
  const { state, actions } = useRecoveryScreen();
  
  // Need targets and dailyModules for modals
  const targets = useFitBroStore((s) => s.targets);
  const dailyModules = useFitBroStore((s) => s.dailyModules);
  const workoutSchedules = useFitBroStore((s) => s.workoutSchedules);
  const weeklyTemplate = useFitBroStore((s) => s.weeklyTemplate);

  if (!hydrated) {
    return <RecoverySkeleton />;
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
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1">
            <Text className="text-3xl font-bold tracking-tight text-foreground">Recovery</Text>
            <Text className="mt-1 text-sm text-muted-foreground">
              {formatIndonesianDate(parseLocalDate(state.selectedDate))}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Buka kalender konsistensi"
            onPress={() => actions.setIsCalendarOpen(true)}
            className="min-h-[44px] flex-row items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 active:opacity-80">
            <Calendar size={16} color={Tone.foreground} strokeWidth={2} />
            <Text className="text-xs font-semibold text-foreground">Kalender</Text>
          </Pressable>
        </View>

        {state.isReadOnly ? (
          <View className="mt-3 flex-row items-center gap-2 rounded-xl border border-border bg-secondary/50 px-3.5 py-2.5">
            <Lock size={15} color={Tone.mutedForeground} strokeWidth={2} />
            <Text className="flex-1 text-xs text-muted-foreground">
              Mode Read-Only aktif untuk tanggal ini.
            </Text>
          </View>
        ) : null}

        <HealthConnectCard
          permissionState={state.healthPermissionState}
          syncStatus={state.healthSyncStatus}
          syncError={state.healthSyncError}
          lastSyncedAt={state.healthLastSyncedAt}
          metrics={state.selectedHealth}
          dateLabel={formatShortIndonesianDate(state.selectedDate, false)}
          onConnect={() => void actions.syncHealthConnect({ interactive: true })}
          onSyncNow={() => void actions.syncHealthConnect({ interactive: false })}
          onOpenSettings={openHealthConnectSettingsScreen}
        />

        <SleepWeekCard
          days={state.weekEntries}
          weekRangeLabel={formatWeekRange(parseLocalDate(state.todayDate))}
        />

        <RecoveryKpiRow averages={state.averages} targetSleepMinutes={targets.targetSleepMin} />

        {state.deloadAlert?.active ? (
          <Card className="mt-4 border-primary/35 bg-primary-soft/55 p-4">
            <View className="flex-row items-start gap-3">
              <View className="mt-0.5">
                <AlertTriangle size={18} color={Tone.primaryLight} strokeWidth={2} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-semibold text-foreground">{state.deloadAlert.title}</Text>
                <Text className="mt-1.5 text-xs leading-5 text-muted-foreground">
                  {state.deloadAlert.message}
                </Text>
                <Text className="mt-2 text-xs text-muted-foreground">{state.deloadAlert.footnote}</Text>
              </View>
            </View>
          </Card>
        ) : null}

        <Card className="mt-4 flex-row items-center justify-between gap-3 p-4">
          <View className="flex-1">
            <Text className="text-sm font-semibold text-foreground">Hari istirahat minggu ini</Text>
            <Text className="mt-0.5 text-xs text-muted-foreground">
              {state.restDaysCount} dari {state.plannedRestCount} sesuai jadwal
            </Text>
          </View>
          {!state.isReadOnly ? (
            <Button
              variant={state.selectedRec.isRestDay ? 'secondary' : 'outline'}
              size="sm"
              label={state.selectedRec.isRestDay ? 'Batalkan istirahat' : 'Tandai hari ini istirahat'}
              className="rounded-xl px-3.5"
              onPress={() => actions.toggleTodayRestFlag(state.selectedDate)}
            />
          ) : null}
        </Card>

        {!state.isReadOnly ? (
          <>
            <Button
              size="lg"
              className="mt-4 rounded-xl"
              accessibilityLabel="Catat recovery hari ini"
              onPress={() => actions.setIsLogModalOpen(true)}>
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
        visible={state.isLogModalOpen}
        initialIsRestDay={state.selectedRec.isRestDay}
        initialSleepMinutes={state.effectiveSleepMinutes}
        initialSleepQuality={state.selectedRec.sleepQuality}
        initialEnergy={state.selectedRec.energy}
        initialFatigue={state.selectedRec.fatigue}
        onClose={() => actions.setIsLogModalOpen(false)}
        onSave={actions.handleSaveRecovery}
      />

      <ConsistencyCalendarModal
        visible={state.isCalendarOpen}
        selectedDate={state.selectedDate}
        todayDate={state.todayDate}
        dailyModules={dailyModules}
        workoutSchedules={workoutSchedules}
        weeklyTemplate={weeklyTemplate}
        onSelectDate={actions.setSelectedDate}
        onClose={() => actions.setIsCalendarOpen(false)}
      />
    </View>
  );
}
