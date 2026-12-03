import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { formatDuration } from '@/core/utils/date';
import { formatDecimal } from '@/core/utils/format';

import type { RecoveryAverages } from '../services/recoveryStats';

type RecoveryKpiRowProps = {
  averages: RecoveryAverages;
  targetSleepMinutes: number;
};

export function RecoveryKpiRow({ averages, targetSleepMinutes }: RecoveryKpiRowProps) {
  const sleepProgress =
    averages.avgSleepMinutes !== null ? (averages.avgSleepMinutes / targetSleepMinutes) * 100 : 0;
  const energyProgress = averages.avgEnergy !== null ? (averages.avgEnergy / 5) * 100 : 0;
  const fatigueProgress = averages.avgFatigue !== null ? (averages.avgFatigue / 5) * 100 : 0;

  return (
    <View className="mt-3 flex-row gap-2.5">
      <Card className="flex-1 p-3.5">
        <Text className="text-2xs text-muted-foreground">Tidur rata-rata</Text>
        <Text className="mt-1.5 text-lg font-bold text-foreground">
          {averages.avgSleepMinutes !== null ? formatDuration(averages.avgSleepMinutes) : '-'}
        </Text>
        <Text className="mt-0.5 text-2xs text-muted-foreground">
          Target {formatDuration(targetSleepMinutes)}
        </Text>
        <Progress
          value={sleepProgress}
          className="mt-2.5 h-1.5"
          indicatorClassName="bg-primary-light"
        />
      </Card>

      <Card className="flex-1 p-3.5">
        <Text className="text-2xs text-muted-foreground">Energi</Text>
        <Text className="mt-1.5 text-lg font-bold text-foreground">
          {averages.avgEnergy !== null ? `${formatDecimal(averages.avgEnergy)} / 5` : '-'}
        </Text>
        <Text className="mt-0.5 text-2xs text-muted-foreground">Rata-rata 7 hari</Text>
        <Progress
          value={energyProgress}
          className="mt-2.5 h-1.5"
          indicatorClassName="bg-primary-light"
        />
      </Card>

      <Card className="flex-1 p-3.5">
        <Text className="text-2xs text-muted-foreground">Kelelahan</Text>
        <Text className="mt-1.5 text-lg font-bold text-foreground">
          {averages.avgFatigue !== null ? `${formatDecimal(averages.avgFatigue)} / 5` : '-'}
        </Text>
        <Text className="mt-0.5 text-2xs text-muted-foreground">Rata-rata 7 hari</Text>
        <Progress
          value={fatigueProgress}
          className="mt-2.5 h-1.5"
          indicatorClassName="bg-primary-light"
        />
      </Card>
    </View>
  );
}
