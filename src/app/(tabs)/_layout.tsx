import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { Apple, Dumbbell, HeartPulse, House, Settings } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

type TabDefinition = {
  name: string;
  href: '/' | '/workout' | '/recovery' | '/nutrition' | '/settings';
  label: string;
  icon: LucideIcon;
};

const TAB_DEFINITIONS: TabDefinition[] = [
  { name: 'today', href: '/', label: 'Today', icon: House },
  { name: 'workout', href: '/workout', label: 'Workout', icon: Dumbbell },
  { name: 'recovery', href: '/recovery', label: 'Recovery', icon: HeartPulse },
  { name: 'nutrition', href: '/nutrition', label: 'Nutrisi', icon: Apple },
  { name: 'settings', href: '/settings', label: 'Settings', icon: Settings },
];

const styles = StyleSheet.create({
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
  },
});

type TabButtonProps = {
  label: string;
  icon: LucideIcon;
  isFocused?: boolean;
  onPress?: PressableProps['onPress'];
  onLongPress?: PressableProps['onLongPress'];
};

function TabButton({ label, icon: Icon, isFocused, ...props }: TabButtonProps) {
  return (
    <Pressable
      {...props}
      style={styles.tabButton}
      accessibilityRole="tab"
      accessibilityState={{ selected: Boolean(isFocused) }}
      accessibilityLabel={label}>
      <View
        className={cn(
          'h-8 w-12 items-center justify-center rounded-full',
          isFocused && 'bg-primary/20'
        )}>
        <Icon
          size={20}
          color={isFocused ? Tone.primaryLight : Tone.mutedForeground}
          strokeWidth={2}
        />
      </View>
      <Text
        className={cn(
          'text-2xs font-medium',
          isFocused ? 'text-primary-light' : 'text-muted-foreground'
        )}>
        {label}
      </Text>
    </Pressable>
  );
}

function TabBar({ children }: { children?: ReactNode }) {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={{ paddingBottom: Math.max(insets.bottom, 10) }}
      className="absolute bottom-0 left-0 right-0 px-3">
      <View className="mb-1 flex-row items-center rounded-[28px] border border-border bg-card px-1.5 py-1.5">
        {children}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <TabBar>
          {TAB_DEFINITIONS.map(({ name, href, label, icon }) => (
            <TabTrigger key={name} name={name} href={href} asChild>
              <TabButton label={label} icon={icon} />
            </TabTrigger>
          ))}
        </TabBar>
      </TabList>
    </Tabs>
  );
}
