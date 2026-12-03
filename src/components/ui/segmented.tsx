import { Pressable, Text, View } from 'react-native';

import { cn } from '@/lib/utils';

export type SegmentedOption = {
  value: string;
  label: string;
};

export type SegmentedControlProps = {
  options: SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  accessibilityLabel?: string;
};

export function SegmentedControl({
  options,
  value,
  onChange,
  className,
  accessibilityLabel,
}: SegmentedControlProps) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      className={cn('flex-row rounded-xl bg-secondary/70 p-1', className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            className={cn(
              'min-h-[40px] flex-1 items-center justify-center rounded-lg px-3',
              active && 'bg-primary'
            )}>
            <Text
              className={cn(
                'text-xs font-semibold',
                active ? 'text-primary-foreground' : 'text-muted-foreground'
              )}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
