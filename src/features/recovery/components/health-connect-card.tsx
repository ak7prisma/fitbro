import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Watch,
} from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type {
  HealthMetricsRecord,
  HealthPermissionState,
  HealthSyncStatusType,
} from '@/core/store/seedData';
import { formatDuration, getLocalDateString } from '@/core/utils/date';
import { Tone } from '@/theme/tokens';

type HealthConnectCardProps = {
  permissionState: HealthPermissionState;
  syncStatus: HealthSyncStatusType;
  syncError: string | null;
  lastSyncedAt: string | null;
  metrics: HealthMetricsRecord | undefined;
  dateLabel: string;
  onConnect: () => void;
  onSyncNow: () => void;
  onOpenSettings: () => void;
};

function formatClock(iso: string): string {
  const date = new Date(iso);
  const today = getLocalDateString();
  if (getLocalDateString(date) === today) {
    return `${String(date.getHours()).padStart(2, '0')}.${String(date.getMinutes()).padStart(2, '0')}`;
  }
  return `${date.getDate()}/${date.getMonth() + 1} ${String(date.getHours()).padStart(2, '0')}.${String(
    date.getMinutes()
  ).padStart(2, '0')}`;
}

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-w-[46%] flex-1 rounded-xl border border-border bg-secondary/45 px-3 py-2">
      <Text className="text-2xs uppercase tracking-[0.8px] text-muted-foreground">{label}</Text>
      <Text className="mt-1 text-sm font-semibold text-foreground">{value}</Text>
    </View>
  );
}

export function HealthConnectCard({
  permissionState,
  syncStatus,
  syncError,
  lastSyncedAt,
  metrics,
  dateLabel,
  onConnect,
  onSyncNow,
  onOpenSettings,
}: HealthConnectCardProps) {
  const isSyncing = syncStatus === 'syncing';
  const isGranted = permissionState === 'granted';
  const isUnavailable =
    permissionState === 'unavailable' || permissionState === 'update_required';

  const metricCells = metrics
    ? [
        metrics.sleepMinutes !== null
          ? { label: 'Tidur', value: formatDuration(metrics.sleepMinutes) }
          : null,
        metrics.restingHeartRateBpm !== null
          ? { label: 'RHR', value: `${metrics.restingHeartRateBpm} bpm` }
          : null,
        metrics.avgHeartRateBpm !== null
          ? { label: 'Rata-rata HR', value: `${metrics.avgHeartRateBpm} bpm` }
          : null,
        metrics.hrvRmssdMs !== null
          ? { label: 'HRV', value: `${metrics.hrvRmssdMs.toFixed(1)} ms` }
          : null,
        metrics.steps !== null
          ? { label: 'Langkah', value: metrics.steps.toLocaleString('id-ID') }
          : null,
        metrics.distanceM !== null
          ? { label: 'Jarak', value: `${(metrics.distanceM / 1000).toFixed(2)} km` }
          : null,
        metrics.activeCaloriesKcal !== null
          ? { label: 'Kalori aktif', value: `${Math.round(metrics.activeCaloriesKcal)} kkal` }
          : null,
        metrics.oxygenSaturationPct !== null
          ? { label: 'SpO2', value: `${metrics.oxygenSaturationPct.toFixed(1)}%` }
          : null,
        metrics.respiratoryRateBpm !== null
          ? { label: 'Napas', value: `${metrics.respiratoryRateBpm.toFixed(1)}/menit` }
          : null,
      ].filter((cell): cell is { label: string; value: string } => cell !== null)
    : [];

  return (
    <Card className="mt-4 p-4">
      <View className="flex-row items-center gap-2">
        <Watch size={18} color={Tone.primaryLight} strokeWidth={2} />
        <Text className="flex-1 text-base font-semibold text-foreground">Health Connect</Text>
        {isGranted ? (
          <View className="flex-row items-center gap-1">
            <CheckCircle2 size={14} color={Tone.primaryLight} strokeWidth={2} />
            <Text className="text-xs font-medium text-primary-light">Terhubung</Text>
          </View>
        ) : null}
      </View>

      {isUnavailable ? (
        <View className="mt-2 flex-row items-start gap-2 rounded-xl border border-border bg-secondary/45 px-3 py-2.5">
          <AlertTriangle size={15} color={Tone.mutedForeground} strokeWidth={2} />
          <Text className="flex-1 text-xs leading-5 text-muted-foreground">
            {permissionState === 'update_required'
              ? 'Health Connect perlu diperbarui.'
              : 'Health Connect tidak didukung di HP ini.'}
          </Text>
        </View>
      ) : null}

      {!isGranted && !isUnavailable ? (
        <View className="mt-2 gap-2">
          <Button
            label={isSyncing ? 'Menyiapkan...' : 'Hubungkan Health Connect'}
            disabled={isSyncing}
            onPress={onConnect}
          />
        </View>
      ) : null}

      {isGranted ? (
        <>
          <View className="mt-3 flex-row items-center justify-between gap-2">
            <Text className="flex-1 text-xs text-muted-foreground">
              {lastSyncedAt ? `Terakhir sinkron ${formatClock(lastSyncedAt)}` : 'Belum pernah sinkron'}
            </Text>
            <Button
              variant="outline"
              size="sm"
              disabled={isSyncing}
              onPress={onSyncNow}
              accessibilityLabel="Sinkronkan data Health Connect sekarang">
              <RefreshCw size={15} color={Tone.foreground} strokeWidth={2} />
              <Text className="text-xs font-semibold text-foreground">
                {isSyncing ? 'Menyinkronkan...' : 'Sinkronkan'}
              </Text>
            </Button>
          </View>

          <Text className="mt-3 text-xs font-medium text-muted-foreground">
            Data {dateLabel}
          </Text>

          {metricCells.length > 0 ? (
            <View className="mt-2 flex-row flex-wrap gap-2">
              {metricCells.map((cell) => (
                <MetricCell key={cell.label} label={cell.label} value={cell.value} />
              ))}
            </View>
          ) : (
            <Text className="mt-2 text-xs leading-5 text-muted-foreground">
              Belum ada data. Pastikan Mi Fitness sudah sinkron ke Health Connect.
            </Text>
          )}
        </>
      ) : null}

      {syncError ? (
        <View className="mt-3 flex-row items-start gap-2 rounded-xl border border-border bg-secondary/45 px-3 py-2.5">
          <AlertTriangle size={15} color={Tone.foreground} strokeWidth={2} />
          <Text className="flex-1 text-xs leading-5 text-foreground">Gagal sinkron: {syncError}</Text>
        </View>
      ) : null}

      {isGranted || isUnavailable ? (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 self-start px-0"
          onPress={onOpenSettings}
          accessibilityLabel="Buka pengaturan Health Connect">
          <ExternalLink size={14} color={Tone.mutedForeground} strokeWidth={2} />
          <Text className="text-xs font-medium text-muted-foreground">
            Buka pengaturan Health Connect
          </Text>
        </Button>
      ) : null}
    </Card>
  );
}
