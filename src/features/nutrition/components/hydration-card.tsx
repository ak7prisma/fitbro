import { Droplet } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { formatThousands } from '@/core/utils/format';
import { Tone } from '@/theme/tokens';

type HydrationCardProps = {
  currentMl: number;
  targetMl: number;
  isReadOnly: boolean;
  onAddAmount: (amountMl: number) => void;
  onOpenCustom: () => void;
};

export function HydrationCard({
  currentMl,
  targetMl,
  isReadOnly,
  onAddAmount,
  onOpenCustom,
}: HydrationCardProps) {
  const pct = targetMl > 0 ? (currentMl / targetMl) * 100 : 0;

  return (
    <Card className="mt-3.5 p-4">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2">
          <Droplet size={16} color={Tone.primaryLight} strokeWidth={2} />
          <Text className="text-base font-semibold text-foreground">Hidrasi</Text>
        </View>
        <Text className="text-sm text-muted-foreground">
          {formatThousands(currentMl)} / {formatThousands(targetMl)} ml
        </Text>
      </View>

      <Progress value={pct} className="mt-3 h-2.5" indicatorClassName="bg-primary-light" />

      {!isReadOnly ? (
        <View className="mt-3.5 flex-row gap-2.5">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tambah hidrasi 250 ml"
            onPress={() => onAddAmount(250)}
            className="min-h-[44px] flex-1 items-center justify-center rounded-xl border border-primary/35 bg-primary-soft/80 px-3 active:opacity-80">
            <Text className="text-sm font-semibold text-foreground">+250 ml</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tambah hidrasi 500 ml"
            onPress={() => onAddAmount(500)}
            className="min-h-[44px] flex-1 items-center justify-center rounded-xl border border-primary/35 bg-primary-soft/80 px-3 active:opacity-80">
            <Text className="text-sm font-semibold text-foreground">+500 ml</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Masukkan jumlah hidrasi lainnya"
            onPress={onOpenCustom}
            className="min-h-[44px] flex-1 items-center justify-center rounded-xl border border-border bg-card px-3 active:opacity-80">
            <Text className="text-sm font-semibold text-foreground">Lainnya</Text>
          </Pressable>
        </View>
      ) : null}
    </Card>
  );
}
