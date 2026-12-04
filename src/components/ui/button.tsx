import { cva, type VariantProps } from 'class-variance-authority';
import { Pressable, Text, type PressableProps } from 'react-native';

import { cn } from '@/lib/utils';

const buttonVariants = cva('flex-row items-center justify-center gap-2 rounded-xl', {
  variants: {
    variant: {
      default: 'bg-primary',
      secondary: 'bg-secondary',
      outline: 'border border-border bg-transparent',
      ghost: 'bg-transparent',
      destructive: 'bg-destructive',
    },
    size: {
      default: 'min-h-[44px] px-5 py-2.5',
      sm: 'min-h-[40px] px-4 py-2',
      lg: 'min-h-[52px] px-6 py-3',
      icon: 'h-12 w-12',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

const buttonTextVariants = cva('text-sm font-semibold', {
  variants: {
    variant: {
      default: 'text-primary-foreground',
      secondary: 'text-secondary-foreground',
      outline: 'text-foreground',
      ghost: 'text-foreground',
      destructive: 'text-destructive-foreground',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

export type ButtonProps = PressableProps &
  VariantProps<typeof buttonVariants> & {
    className?: string;
    textClassName?: string;
    label?: string;
    children?: React.ReactNode;
  };

export function Button({
  className,
  variant,
  size,
  label,
  textClassName,
  children,
  disabled,
  accessibilityState,
  ...props
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ ...accessibilityState, disabled: Boolean(disabled) }}
      className={cn(
        buttonVariants({ variant, size }),
        disabled ? 'opacity-50' : 'active:opacity-80',
        className
      )}
      {...props}>
      {children ??
        (label ? (
          <Text className={cn(buttonTextVariants({ variant }), textClassName)}>{label}</Text>
        ) : null)}
    </Pressable>
  );
}
