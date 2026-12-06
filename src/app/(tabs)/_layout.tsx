import { usePathname } from 'expo-router';
import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { Apple, Dumbbell, HeartPulse, House, Settings, type LucideIcon } from 'lucide-react-native';

import { SpotlightTabBar, SpotlightTabButton } from '@/components/ui/spotlight-tab-bar';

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

export default function TabsLayout() {
  const pathname = usePathname();
  const matchedIndex = TAB_DEFINITIONS.findIndex((tab) =>
    tab.href === '/' ? pathname === '/' || pathname === '/today' : pathname.startsWith(tab.href)
  );
  const activeIndex = matchedIndex >= 0 ? matchedIndex : 0;

  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <SpotlightTabBar activeIndex={activeIndex} tabCount={TAB_DEFINITIONS.length}>
          {TAB_DEFINITIONS.map(({ name, href, label, icon }) => (
            <TabTrigger key={name} name={name} href={href} asChild>
              <SpotlightTabButton label={label} icon={icon} />
            </TabTrigger>
          ))}
        </SpotlightTabBar>
      </TabList>
    </Tabs>
  );
}
