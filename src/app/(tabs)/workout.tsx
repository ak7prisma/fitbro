import { Dumbbell } from 'lucide-react-native';

import { ScreenPlaceholder } from '@/components/screen-placeholder';

export default function WorkoutScreen() {
  return (
    <ScreenPlaceholder
      icon={Dumbbell}
      title="Workout"
      description="Pencatatan sesi, jadwal split, dan rekomendasi progressive overload akan hadir di sprint Gym."
    />
  );
}
