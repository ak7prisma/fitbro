import type { LucideIcon } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Progress } from '@/components/ui/progress';

export type MiniStatProps = {
  icon: LucideIcon;
  color: string;
  label: string;
  value: string;
  progress: number;
  indicatorClassName: string;
};

export function MiniStat({
  icon: Icon,
  color,
  label,
  value,
  progress,
  indicatorClassName,
}: MiniStatProps) {
  const safeProgress = Math.min(100, Math.max(0, progress * 100));

  return (
    <View className="flex-1">
      <View className="flex-row items-center gap-1.5">
        <Icon size={13} color={color} strokeWidth={2} />
        <Text className="text-2xs uppercase tracking-wide text-muted-foreground">{label}</Text>
      </View>
      <Text numberOfLines={1} className="mt-1 text-sm font-semibold text-foreground">
        {value}
      </Text>
      <Progress
        value={safeProgress}
        className="mt-2 h-1 bg-white/10"
        indicatorClassName={indicatorClassName}
      />
    </View>
  );
}
