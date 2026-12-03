import { Trophy } from 'lucide-react-native';
import { Fragment } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatDecimal } from '@/core/utils/format';
import { Tone } from '@/theme/tokens';

import type { WorkoutPrItem } from '../workout.sample';

function formatWeight(value: number): string {
  return Number.isInteger(value) ? String(value) : formatDecimal(value, 1);
}

export function TodayPrCard({ items }: { items: WorkoutPrItem[] }) {
  return (
    <Card className="mt-4 border-primary/25 p-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Trophy size={16} color={Tone.primaryLight} strokeWidth={2} />
          <Text className="text-base font-semibold text-foreground">PR hari ini</Text>
        </View>
        <View className="rounded-full bg-secondary px-3 py-1">
          <Text className="text-xs font-semibold text-primary-light">
            {items.length} rekor baru
          </Text>
        </View>
      </View>

      {items.length === 0 ? (
        <Text className="mt-3 text-xs leading-5 text-muted-foreground">
          Belum ada rekor baru hari ini. Catat sesi latihan dengan beban atau repetisi lebih tinggi
          untuk memicu deteksi PR otomatis.
        </Text>
      ) : (
        <View className="mt-3">
          {items.map((item, index) => (
            <Fragment key={item.id}>
              {index > 0 ? <Separator className="my-3 bg-border/80" /> : null}
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-foreground">{item.exerciseName}</Text>
                  <Text className="mt-0.5 text-xs text-muted-foreground">
                    {formatWeight(item.weightKg)} kg × {item.reps} · est. 1RM {item.estOneRepMaxKg}{' '}
                    kg
                  </Text>
                </View>
                <Text className="text-sm font-bold text-primary-light">
                  +{formatWeight(item.deltaKg)} kg
                </Text>
              </View>
            </Fragment>
          ))}

          <Text className="mt-3.5 text-xs text-muted-foreground">
            Muncul setelah sesi selesai dan rekor terdeteksi.
          </Text>
        </View>
      )}
    </Card>
  );
}
