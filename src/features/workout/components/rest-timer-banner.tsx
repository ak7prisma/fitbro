import { Check, Timer } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import { formatRestCountdown, MAX_REST_SECONDS } from '../services/activeSession';

export type RestTimerState = {
  endAtMs: number;
  totalSec: number;
  exerciseId: string;
  exerciseName: string;
  completedSetNumber: number;
};

type RestTimerBannerProps = {
  timer: RestTimerState;
  onAddSeconds: (seconds: number) => void;
  onCompleteRest: () => void;
};

const QUICK_ADD_OPTIONS: { label: string; seconds: number }[] = [
  { label: '+30 dtk', seconds: 30 },
  { label: '+1 mnt', seconds: 60 },
  { label: '+2 mnt', seconds: 120 },
];

export function RestTimerBanner({
  timer,
  onAddSeconds,
  onCompleteRest,
}: RestTimerBannerProps) {
  const [remainingSec, setRemainingSec] = useState(() =>
    Math.max(0, Math.ceil((timer.endAtMs - Date.now()) / 1000))
  );
  const completedRef = useRef(false);

  useEffect(() => {
    completedRef.current = false;
    const syncRemaining = () => {
      const next = Math.max(0, Math.ceil((timer.endAtMs - Date.now()) / 1000));
      setRemainingSec(next);
      if (next <= 0 && !completedRef.current) {
        completedRef.current = true;
        onCompleteRest();
      }
    };

    syncRemaining();
    const id = setInterval(syncRemaining, 250);
    return () => clearInterval(id);
  }, [onCompleteRest, timer.endAtMs]);

  const progressPct =
    timer.totalSec > 0 ? Math.min(100, Math.round((remainingSec / timer.totalSec) * 100)) : 0;
  const isAtMaxRest = remainingSec >= MAX_REST_SECONDS;

  return (
    <View className="mt-3 rounded-2xl border border-primary/40 bg-primary-soft p-3.5">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-2">
          <View className="h-8 w-8 items-center justify-center rounded-full bg-primary/25">
            <Timer size={16} color={Tone.primaryLight} strokeWidth={2.2} />
          </View>
          <View className="flex-1">
            <Text className="text-2xs font-bold uppercase tracking-[1.2px] text-primary-light">
              Fase Rest · Maks 10:00
            </Text>
            <Text numberOfLines={1} className="text-xs text-muted-foreground">
              Setelah {timer.exerciseName} · Set #{timer.completedSetNumber}
            </Text>
          </View>
        </View>
        <Text className="text-2xl font-bold tabular-nums text-foreground">
          {formatRestCountdown(remainingSec)}
        </Text>
      </View>

      <View className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <View
          className="h-full rounded-full bg-primary"
          style={{ width: `${progressPct}%` }}
        />
      </View>

      <View className="mt-3 flex-row items-center gap-1.5">
        {QUICK_ADD_OPTIONS.map((opt) => (
          <Pressable
            key={opt.seconds}
            accessibilityRole="button"
            accessibilityLabel={`Tambah waktu istirahat ${opt.label}`}
            accessibilityState={{ disabled: isAtMaxRest }}
            disabled={isAtMaxRest}
            onPress={() => onAddSeconds(opt.seconds)}
            className={cn(
              'min-h-[38px] items-center justify-center rounded-xl border border-border bg-card px-2.5 py-1.5',
              isAtMaxRest ? 'opacity-40' : 'active:opacity-80'
            )}>
            <Text className="text-xs font-semibold text-foreground">{opt.label}</Text>
          </Pressable>
        ))}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Selesaikan rest sekarang"
          onPress={onCompleteRest}
          className="min-h-[38px] flex-1 flex-row items-center justify-center gap-1 rounded-xl bg-primary px-3 py-1.5 active:opacity-80">
          <Check size={14} color={Tone.white} strokeWidth={2.4} />
          <Text className="text-xs font-semibold text-primary-foreground">Selesai Rest</Text>
        </Pressable>
      </View>
    </View>
  );
}
