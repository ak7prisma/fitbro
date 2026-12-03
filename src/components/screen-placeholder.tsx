import type { LucideIcon } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Tone } from '@/theme/tokens';

export function ScreenPlaceholder({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 items-center justify-center bg-background px-8"
      style={{ paddingTop: insets.top, paddingBottom: 140 }}>
      <View className="h-16 w-16 items-center justify-center rounded-2xl border border-border bg-card">
        <Icon size={28} color={Tone.primaryLight} strokeWidth={2} />
      </View>
      <Text className="mt-5 text-xl font-semibold text-foreground">{title}</Text>
      <Text className="mt-2 max-w-[280px] text-center text-sm leading-5 text-muted-foreground">
        {description}
      </Text>
      <View className="mt-4 rounded-full border border-border bg-card px-3 py-1">
        <Text className="text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
          Segera hadir
        </Text>
      </View>
    </View>
  );
}
