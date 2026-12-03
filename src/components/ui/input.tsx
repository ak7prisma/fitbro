import { TextInput, type TextInputProps } from 'react-native';

import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

export type InputProps = TextInputProps & {
  className?: string;
};

export function Input({ className, placeholderTextColor = Tone.mutedForeground, ...props }: InputProps) {
  return (
    <TextInput
      placeholderTextColor={placeholderTextColor}
      className={cn(
        'min-h-[44px] rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm text-foreground',
        className
      )}
      {...props}
    />
  );
}
