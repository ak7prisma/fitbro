import { View } from 'react-native';

import { Skeleton, SkeletonCircle } from '@/components/ui/skeleton';
import { SkeletonScreen } from '@/components/ui/skeleton-screen';

const SECTION_ROW_COUNTS = [2, 4, 3];

export function SettingsSkeleton() {
  return (
    <SkeletonScreen>
      <Skeleton width="36%" height={30} radius={9} />

      <View className="mt-4 rounded-2xl border border-border bg-card p-4">
        <View className="flex-row items-center gap-3.5">
          <SkeletonCircle size={68} />
          <View className="flex-1 gap-2">
            <Skeleton width="55%" height={16} radius={6} />
            <Skeleton width="70%" height={10} radius={5} />
            <Skeleton width="85%" height={9} radius={5} />
            <Skeleton width="45%" height={10} radius={5} />
          </View>
        </View>
      </View>

      {SECTION_ROW_COUNTS.map((rowCount, section) => (
        <View key={section} className="mt-5">
          <Skeleton width={110} height={9} radius={5} />
          <View className="mt-2.5 rounded-2xl border border-border bg-card px-4 py-2">
            {Array.from({ length: rowCount }).map((_, row) => (
              <View key={row}>
                <View className="flex-row items-center gap-3 py-2.5">
                  <SkeletonCircle size={36} />
                  <Skeleton width="45%" height={12} radius={6} />
                  <View className="flex-1" />
                  <Skeleton width={54} height={10} radius={5} />
                  <SkeletonCircle size={16} />
                </View>
                {row < rowCount - 1 ? <Skeleton height={1} radius={0} /> : null}
              </View>
            ))}
          </View>
        </View>
      ))}
    </SkeletonScreen>
  );
}
