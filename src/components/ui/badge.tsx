import { cva, type VariantProps } from 'class-variance-authority';
import { Text, View, type TextProps, type ViewProps } from 'react-native';

import { cn } from '@/lib/utils';

const badgeVariants = cva('flex-row items-center gap-1.5 rounded-full px-2.5 py-1', {
  variants: {
    variant: {
      default: 'bg-primary/15',
      secondary: 'bg-secondary',
      outline: 'border border-border bg-transparent',
      success: 'bg-workout/15',
      warning: 'bg-calorie/15',
      destructive: 'bg-destructive/20',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

const badgeTextVariants = cva('text-xs font-semibold', {
  variants: {
    variant: {
      default: 'text-primary-light',
      secondary: 'text-secondary-foreground',
      outline: 'text-muted-foreground',
      success: 'text-workout',
      warning: 'text-calorie',
      destructive: 'text-red-300',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export type BadgeProps = ViewProps &
  VariantProps<typeof badgeVariants> & {
    className?: string;
    textClassName?: string;
    label?: string;
  };

export function Badge({ className, variant, label, textClassName, children, ...props }: BadgeProps) {
  return (
    <View className={cn(badgeVariants({ variant }), className)} {...props}>
      {children ??
        (label ? (
          <Text className={cn(badgeTextVariants({ variant }), textClassName)}>{label}</Text>
        ) : null)}
    </View>
  );
}

export function BadgeText({
  className,
  variant,
  ...props
}: TextProps & VariantProps<typeof badgeTextVariants> & { className?: string }) {
  return <Text className={cn(badgeTextVariants({ variant }), className)} {...props} />;
}
