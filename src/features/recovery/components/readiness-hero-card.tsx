import { Moon } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { formatDuration } from '@/core/utils/date';
import { Tone } from '@/theme/tokens';

type ReadinessHeroCardProps = {
  statusLabel: string;
  summaryText: string;
  sleepMinutes: number | null;
  fatigue: number | null;
  energy: number | null;
  footnote: string;
};

export function ReadinessHeroCard({
  statusLabel,
  summaryText,
  sleepMinutes,
  fatigue,
  energy,
  footnote,
}: ReadinessHeroCardProps) {
  return (
    <Card className="mt-4 border-primary/35 bg-primary-soft/75 p-4">
      <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
        STATUS PEMULIHAN HARI INI
      </Text>

      <View className="mt-3 flex-row items-center gap-3">
        <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary">
          <Moon size={22} color={Tone.white} strokeWidth={2} />
        </View>
        <Text className="flex-1 text-2xl font-bold tracking-tight text-foreground">
          {statusLabel}
        </Text>
      </View>

      <Text className="mt-3 text-sm leading-5 text-foreground/90">{summaryText}</Text>

      <View className="mt-3 flex-row flex-wrap gap-2">
        <View className="rounded-full border border-border bg-secondary/85 px-3 py-1">
          <Text className="text-xs font-medium text-foreground">
            Tidur {sleepMinutes !== null ? formatDuration(sleepMinutes) : 'Belum diisi'}
          </Text>
        </View>
        <View className="rounded-full border border-border bg-secondary/85 px-3 py-1">
          <Text className="text-xs font-medium text-foreground">
            Kelelahan {fatigue !== null ? `${fatigue}/5` : '-'}
          </Text>
        </View>
        <View className="rounded-full border border-border bg-secondary/85 px-3 py-1">
          <Text className="text-xs font-medium text-foreground">
            Energi {energy !== null ? `${energy}/5` : '-'}
          </Text>
        </View>
      </View>

      <Text className="mt-3 text-xs text-muted-foreground">{footnote}</Text>
    </Card>
  );
}
