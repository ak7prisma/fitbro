import { View } from 'react-native';

import { Skeleton, SkeletonCircle } from '@/components/ui/skeleton';
import { SkeletonScreen } from '@/components/ui/skeleton-screen';

export function NutritionSkeleton() {
  return (
    <SkeletonScreen>
      <View className="flex-row items-center justify-between gap-2">
        <Skeleton width="34%" height={30} radius={9} />
        <Skeleton width={80} height={12} radius={6} />
      </View>

      <View className="mt-4 rounded-2xl border border-border bg-card p-4">
        <Skeleton width="45%" height={12} radius={6} />
        <Skeleton className="mt-3" width="40%" height={34} radius={8} />
        <Skeleton className="mt-3" height={8} radius={4} />
        <View className="mt-4 flex-row gap-3">
          {[0, 1, 2].map((index) => (
            <View key={index} className="flex-1 gap-2">
              <Skeleton width="70%" height={9} radius={5} />
              <Skeleton width="90%" height={11} radius={5} />
              <Skeleton height={4} radius={2} />
            </View>
          ))}
        </View>
      </View>

      {[0, 1, 2].map((index) => (
        <View key={index} className="mt-3 rounded-2xl border border-border bg-card p-4">
          <View className="flex-row items-center justify-between">
            <Skeleton width="30%" height={14} radius={6} />
            <SkeletonCircle size={28} />
          </View>
          <View className="mt-3 gap-3">
            {[0, 1].map((row) => (
              <View key={row} className="flex-row items-center gap-3">
                <SkeletonCircle size={30} />
                <View className="flex-1 gap-2">
                  <Skeleton width="65%" height={10} radius={5} />
                  <Skeleton width="40%" height={8} radius={4} />
                </View>
                <Skeleton width={44} height={16} radius={6} />
              </View>
            ))}
          </View>
        </View>
      ))}

      <View className="mt-3 rounded-2xl border border-border bg-card p-4">
        <View className="flex-row items-center justify-between">
          <Skeleton width="40%" height={12} radius={6} />
          <Skeleton width={60} height={10} radius={5} />
        </View>
        <Skeleton className="mt-3" width="35%" height={28} radius={7} />
        <View className="mt-3 flex-row gap-2">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="flex-1" height={36} radius={9} />
          ))}
        </View>
      </View>
    </SkeletonScreen>
  );
}
