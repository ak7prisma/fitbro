import { X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

export type RecoveryFormPayload = {
  sleepMinutes: number | null;
  sleepQuality: number | null;
  energy: number | null;
  fatigue: number | null;
  isRestDay: boolean;
  complaintNote: string;
};

type LogRecoveryModalProps = {
  visible: boolean;
  initialIsRestDay: boolean;
  initialSleepMinutes: number | null;
  initialSleepQuality: number | null;
  initialEnergy: number | null;
  initialFatigue: number | null;
  onClose: () => void;
  onSave: (payload: RecoveryFormPayload) => void;
};

function ScaleSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (next: number | null) => void;
}) {
  return (
    <View className="mt-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </Text>
        <Text className="text-xs font-medium text-primary-light">
          {value !== null ? `${value} / 5` : 'Belum diisi'}
        </Text>
      </View>
      <View className="mt-2 flex-row gap-2">
        {[1, 2, 3, 4, 5].map((score) => {
          const active = value === score;
          return (
            <Pressable
              key={score}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${label} nilai ${score}`}
              onPress={() => onChange(active ? null : score)}
              className={cn(
                'min-h-[44px] flex-1 items-center justify-center rounded-xl border',
                active ? 'border-primary bg-primary' : 'border-border bg-card'
              )}>
              <Text
                className={cn(
                  'text-sm font-bold',
                  active ? 'text-primary-foreground' : 'text-foreground'
                )}>
                {score}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function LogRecoveryContent({
  initialIsRestDay,
  initialSleepMinutes,
  initialSleepQuality,
  initialEnergy,
  initialFatigue,
  onClose,
  onSave,
}: Omit<LogRecoveryModalProps, 'visible'>) {
  const insets = useSafeAreaInsets();
  const [hoursText, setHoursText] = useState(
    initialSleepMinutes !== null ? String(Math.floor(initialSleepMinutes / 60)) : ''
  );
  const [minutesText, setMinutesText] = useState(
    initialSleepMinutes !== null ? String(initialSleepMinutes % 60) : ''
  );
  const [sleepQuality, setSleepQuality] = useState<number | null>(initialSleepQuality);
  const [energy, setEnergy] = useState<number | null>(initialEnergy);
  const [fatigue, setFatigue] = useState<number | null>(initialFatigue);
  const [isRestDay, setIsRestDay] = useState(initialIsRestDay);
  const [complaintNote, setComplaintNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = () => {
    const hasHours = hoursText.trim().length > 0;
    const hasMinutes = minutesText.trim().length > 0;

    let sleepMinutes: number | null = null;
    if (hasHours || hasMinutes) {
      const h = hasHours ? Number(hoursText) : 0;
      const m = hasMinutes ? Number(minutesText) : 0;
      if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 24 || m < 0 || m >= 60) {
        setErrorMsg('Durasi tidur harus valid (jam 0-24, menit 0-59).');
        return;
      }
      sleepMinutes = Math.round(h * 60 + m);
    }

    setErrorMsg(null);
    onSave({
      sleepMinutes,
      sleepQuality,
      energy,
      fatigue,
      isRestDay,
      complaintNote: complaintNote.trim(),
    });
  };

  return (
    <View className="flex-1 justify-end bg-black/75">
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 20), maxHeight: '90%' }}
        className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-2xs font-semibold uppercase tracking-[1.2px] text-primary-light">
              SENIN, 23 NOVEMBER
            </Text>
            <Text className="mt-0.5 text-xl font-bold text-foreground">Catat recovery hari ini</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup form recovery"
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card">
            <X size={18} color={Tone.foreground} strokeWidth={2} />
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
          <Text className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Durasi tidur (opsional)
          </Text>
          <View className="mt-2 flex-row gap-3">
            <View className="flex-1">
              <Text className="mb-1 text-2xs text-muted-foreground">Jam</Text>
              <Input
                value={hoursText}
                onChangeText={setHoursText}
                keyboardType="number-pad"
                placeholder="Mis. 7"
                accessibilityLabel="Durasi tidur dalam jam"
              />
            </View>
            <View className="flex-1">
              <Text className="mb-1 text-2xs text-muted-foreground">Menit</Text>
              <Input
                value={minutesText}
                onChangeText={setMinutesText}
                keyboardType="number-pad"
                placeholder="Mis. 10"
                accessibilityLabel="Durasi tidur dalam menit"
              />
            </View>
          </View>

          <ScaleSelector label="Kualitas tidur" value={sleepQuality} onChange={setSleepQuality} />
          <ScaleSelector label="Energi" value={energy} onChange={setEnergy} />
          <ScaleSelector label="Kelelahan" value={fatigue} onChange={setFatigue} />

          <View className="mt-4 flex-row items-center justify-between rounded-xl border border-border bg-card p-3.5">
            <View className="flex-1 pr-3">
              <Text className="text-sm font-semibold text-foreground">Tandai hari istirahat</Text>
              <Text className="mt-0.5 text-xs text-muted-foreground">
                Tidak ada sesi latihan beban hari ini
              </Text>
            </View>
            <Switch
              accessibilityLabel="Tandai hari ini sebagai hari istirahat"
              value={isRestDay}
              onValueChange={setIsRestDay}
              trackColor={{ false: Tone.border, true: Tone.primary }}
              thumbColor={Tone.white}
            />
          </View>

          <View className="mt-4 pb-4">
            <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Catatan atau keluhan (opsional)
            </Text>
            <Input
              value={complaintNote}
              onChangeText={setComplaintNote}
              placeholder="Mis. Betis pegal setelah leg day"
              accessibilityLabel="Catatan atau keluhan recovery"
            />
          </View>

          {errorMsg ? <Text className="mb-3 text-xs text-red-400">{errorMsg}</Text> : null}
        </ScrollView>

        <Button
          size="lg"
          label="Simpan recovery"
          className="mt-2 rounded-xl"
          onPress={handleSave}
        />
      </View>
    </View>
  );
}

export function LogRecoveryModal({ visible, ...rest }: LogRecoveryModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={rest.onClose}>
      {visible ? <LogRecoveryContent {...rest} /> : null}
    </Modal>
  );
}
