import { Settings } from 'lucide-react-native';

import { ScreenPlaceholder } from '@/components/screen-placeholder';

export default function SettingsScreen() {
  return (
    <ScreenPlaceholder
      icon={Settings}
      title="Settings"
      description="Profil, unit, target, dan status sinkronisasi akan hadir di sprint Settings."
    />
  );
}
