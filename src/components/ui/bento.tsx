import { View, type ViewProps } from 'react-native';

import { cn } from '@/lib/utils';

export function BentoGrid({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn('gap-3', className)} {...props} />;
}

export function BentoRow({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn('flex-row items-stretch gap-3', className)} {...props} />;
}

export type BentoCellProps = ViewProps & {
  className?: string;
  flex?: number;
};

export function BentoCell({ className, flex = 1, style, ...props }: BentoCellProps) {
  return <View className={cn(className)} style={[{ flex }, style]} {...props} />;
}

export function BentoColumn({ className, ...props }: ViewProps & { className?: string }) {
  return <View className={cn('flex-1 gap-3', className)} {...props} />;
}
