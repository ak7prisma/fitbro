import { View } from 'react-native';

import { Skeleton, SkeletonCircle } from '@/components/ui/skeleton';
import { SkeletonScreen } from '@/components/ui/skeleton-screen';

export function RecoverySkeleton() {
  return (
    <SkeletonScreen>
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1 gap-2">
          <Skeleton width="42%" height={30} radius={9} />
          <Skeleton width="55%" height={12} radius={6} />
        </View>
        <Skeleton width={104} height={44} radius={12} />
      </View>

      <View className="mt-4 rounded-2xl border border-border bg-card p-4">
        <View className="flex-row items-center gap-2">
          <SkeletonCircle size={32} />
          <View className="flex-1 gap-2">
            <Skeleton width="50%" height={12} radius={6} />
            <Skeleton width="35%" height={9} radius={5} />
          </View>
          <Skeleton width={72} height={28} radius={14} />
        </View>
        <View className="mt-3 flex-row gap-2">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="flex-1" height={48} radius={10} />
          ))}
        </View>
      </View>

      <View className="mt-3 rounded-2xl border border-border bg-card p-4">
        <View className="flex-row items-center justify-between">
          <Skeleton width="40%" height={12} radius={6} />
          <Skeleton width={80} height={10} radius={5} />
        </View>
        <View className="mt-4 flex-row items-end justify-between gap-2">
          {Array.from({ length: 7 }).map((_, index) => (
            <Skeleton key={index} className="flex-1" height={20 + ((index * 13) % 46)} radius={4} />
          ))}
        </View>
      </View>

      <View className="mt-3 flex-row gap-3">
        {[0, 1, 2].map((index) => (
          <View
            key={index}
            className="flex-1 gap-2 rounded-2xl border border-border bg-card p-3.5">
            <Skeleton width="70%" height={9} radius={5} />
            <Skeleton width="55%" height={20} radius={6} />
            <Skeleton height={4} radius={2} />
          </View>
        ))}
      </View>

      <View className="mt-3 rounded-2xl border border-border bg-card p-4">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 gap-2">
            <Skeleton width="55%" height={12} radius={6} />
            <Skeleton width="40%" height={9} radius={5} />
          </View>
          <Skeleton width={120} height={34} radius={10} />
        </View>
      </View>
    </SkeletonScreen>
  );
}
