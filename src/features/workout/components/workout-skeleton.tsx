import { View } from 'react-native';

import { Skeleton, SkeletonCircle } from '@/components/ui/skeleton';
import { SkeletonScreen } from '@/components/ui/skeleton-screen';

export function WorkoutSkeleton() {
  return (
    <SkeletonScreen>
      <View className="flex-row items-center justify-between gap-3">
        <Skeleton width="38%" height={30} radius={9} />
        <Skeleton width={124} height={44} radius={12} />
      </View>

      <Skeleton className="mt-4" height={40} radius={10} />

      <View className="mt-3 rounded-2xl border border-border bg-card p-4">
        <View className="flex-row items-center justify-between">
          <Skeleton width={110} height={12} radius={6} />
          <Skeleton width={60} height={10} radius={5} />
        </View>
        <View className="mt-4 flex-row justify-between gap-2">
          {Array.from({ length: 7 }).map((_, index) => (
            <View key={index} className="flex-1 items-center gap-2">
              <SkeletonCircle size={30} />
              <Skeleton width={16} height={8} radius={4} />
            </View>
          ))}
        </View>
      </View>

      <View className="mt-3 rounded-2xl border border-border bg-card p-4">
        <View className="flex-row items-center justify-between">
          <Skeleton width="42%" height={16} radius={6} />
          <Skeleton width={64} height={28} radius={14} />
        </View>
        <View className="mt-4 gap-3">
          {[0, 1, 2].map((index) => (
            <View key={index} className="flex-row items-center gap-3">
              <SkeletonCircle size={36} />
              <View className="flex-1 gap-2">
                <Skeleton width="60%" height={11} radius={5} />
                <Skeleton width="35%" height={9} radius={5} />
              </View>
            </View>
          ))}
        </View>
      </View>

      <View className="mt-3 rounded-2xl border border-border bg-card p-4">
        <Skeleton width="30%" height={12} radius={6} />
        <View className="mt-3 gap-3">
          {[0, 1].map((index) => (
            <View key={index} className="flex-row items-center gap-3">
              <SkeletonCircle size={34} />
              <View className="flex-1 gap-2">
                <Skeleton width="55%" height={11} radius={5} />
                <Skeleton width="40%" height={9} radius={5} />
              </View>
            </View>
          ))}
        </View>
      </View>
    </SkeletonScreen>
  );
}
