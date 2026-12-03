import { HeartPulse } from 'lucide-react-native';

import { ScreenPlaceholder } from '@/components/screen-placeholder';

export default function RecoveryScreen() {
  return (
    <ScreenPlaceholder
      icon={HeartPulse}
      title="Recovery"
      description="Log tidur, postur, dan kesiapan latihan akan hadir di sprint Recovery."
    />
  );
}
