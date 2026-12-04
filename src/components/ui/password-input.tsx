import { Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View, type TextInputProps } from 'react-native';

import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import { Input } from './input';

type PasswordInputProps = Omit<TextInputProps, 'secureTextEntry'> & {
  className?: string;
};

/** Password input field with an accessible show/hide visibility toggle. */
export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <View className="relative justify-center">
      <Input
        {...props}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        className={cn('pr-12', className)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Sembunyikan password' : 'Lihat password'}
        onPress={() => setVisible((prev) => !prev)}
        className="absolute right-1 h-11 w-11 items-center justify-center rounded-xl active:opacity-70">
        {visible ? (
          <EyeOff size={19} color={Tone.mutedForeground} strokeWidth={2} />
        ) : (
          <Eye size={19} color={Tone.mutedForeground} strokeWidth={2} />
        )}
      </Pressable>
    </View>
  );
}
