import { View } from 'react-native';

import { Skeleton, SkeletonCircle } from '@/components/ui/skeleton';
import { SkeletonScreen } from '@/components/ui/skeleton-screen';

function HeroCardSkeleton() {
  return (
    <View className="rounded-2xl border border-border bg-card p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-2">
          <Skeleton width="55%" height={10} radius={5} />
          <Skeleton width="70%" height={18} radius={6} />
          <Skeleton width="45%" height={12} radius={6} />
        </View>
        <Skeleton width={64} height={32} radius={16} />
      </View>
    </View>
  );
}

function MetricCardSkeleton() {
  return (
    <View className="rounded-2xl border border-border bg-card p-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <SkeletonCircle size={32} />
          <Skeleton width={96} height={12} radius={6} />
        </View>
        <Skeleton width={72} height={10} radius={5} />
      </View>
      <Skeleton className="mt-4" width="45%" height={34} radius={8} />
      <Skeleton className="mt-3" height={10} radius={5} />
      <View className="mt-4 flex-row gap-3">
        {[0, 1, 2].map((index) => (
          <View key={index} className="flex-1 gap-2">
            <Skeleton width="70%" height={9} radius={5} />
            <Skeleton width="90%" height={12} radius={6} />
            <Skeleton height={4} radius={2} />
          </View>
        ))}
      </View>
    </View>
  );
}

function BentoRowSkeleton() {
  return (
    <View className="flex-row items-stretch gap-3">
      <View className="rounded-2xl border border-border bg-card p-4" style={{ flex: 1.3 }}>
        <View className="flex-row items-center justify-between">
          <Skeleton width={84} height={12} radius={6} />
          <Skeleton width={48} height={12} radius={6} />
        </View>
        <Skeleton className="mt-4" height={52} radius={8} />
        <Skeleton className="mt-3" width={56} height={24} radius={12} />
      </View>
      <View className="flex-1 gap-3">
        {[0, 1].map((index) => (
          <View key={index} className="flex-1 justify-between rounded-2xl border border-border bg-card p-3.5">
            <Skeleton width="75%" height={9} radius={5} />
            <View className="gap-2">
              <Skeleton width="60%" height={18} radius={6} />
              <Skeleton width="80%" height={9} radius={5} />
              <Skeleton height={4} radius={2} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function WideCardSkeleton({ lines = 2 }: { lines?: number }) {
  return (
    <View className="rounded-2xl border border-border bg-card p-4">
      <View className="flex-row items-center gap-2">
        <SkeletonCircle size={36} />
        <View className="flex-1 gap-2">
          <Skeleton width="55%" height={12} radius={6} />
          <Skeleton width="40%" height={10} radius={5} />
        </View>
      </View>
      <View className="mt-3 gap-2">
        {Array.from({ length: lines }).map((_, index) => (
          <Skeleton key={index} height={10} radius={5} width={index === lines - 1 ? '70%' : '100%'} />
        ))}
      </View>
    </View>
  );
}

export function HomeSkeleton() {
  return (
    <SkeletonScreen>
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1 gap-2">
          <Skeleton width="45%" height={24} radius={8} />
          <Skeleton width="60%" height={12} radius={6} />
        </View>
        <View className="flex-row items-center gap-2">
          <Skeleton width={92} height={38} radius={19} />
          <Skeleton width={86} height={38} radius={19} />
        </View>
      </View>

      <View className="mt-3 gap-3">
        <HeroCardSkeleton />
        <MetricCardSkeleton />
      </View>

      <View className="mt-6 gap-3">
        <View className="flex-row items-center justify-between">
          <Skeleton width={96} height={20} radius={7} />
          <Skeleton width={72} height={24} radius={12} />
        </View>
        <Skeleton height={40} radius={10} />
        <WideCardSkeleton lines={3} />
        <BentoRowSkeleton />
        <WideCardSkeleton lines={2} />
      </View>
    </SkeletonScreen>
  );
}
