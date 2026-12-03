import { X } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tone } from '@/theme/tokens';

type CustomHydrationModalProps = {
  visible: boolean;
  onClose: () => void;
  onConfirm: (amountMl: number) => void;
};

function CustomHydrationContent({
  onClose,
  onConfirm,
}: Omit<CustomHydrationModalProps, 'visible'>) {
  const insets = useSafeAreaInsets();
  const [amountText, setAmountText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirm = () => {
    const trimmed = amountText.trim();
    if (!trimmed) {
      setErrorMsg('Masukkan jumlah cairan dalam ml.');
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 5000) {
      setErrorMsg('Jumlah harus berupa angka antara 0 dan 5000 ml.');
      return;
    }
    setErrorMsg(null);
    onConfirm(Math.round(parsed));
  };

  return (
    <View className="flex-1 justify-end bg-black/75">
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 20) }}
        className="rounded-t-3xl border-t border-border bg-background px-4 pt-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-xl font-bold text-foreground">Tambah hidrasi</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup dialog hidrasi"
            onPress={onClose}
            className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card">
            <X size={18} color={Tone.foreground} strokeWidth={2} />
          </Pressable>
        </View>

        <Text className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Jumlah (ml)
        </Text>
        <Input
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="number-pad"
          placeholder="Mis. 350"
          accessibilityLabel="Jumlah air minum dalam ml"
          className="mt-2"
        />

        {errorMsg ? <Text className="mt-1.5 text-xs text-red-400">{errorMsg}</Text> : null}

        <View className="mt-5 flex-row gap-3">
          <Button
            variant="outline"
            size="lg"
            label="Batal"
            className="flex-1 rounded-xl"
            onPress={onClose}
          />
          <Button
            size="lg"
            label="Tambahkan"
            className="flex-1 rounded-xl"
            onPress={handleConfirm}
          />
        </View>
      </View>
    </View>
  );
}

export function CustomHydrationModal({ visible, ...rest }: CustomHydrationModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={rest.onClose}>
      {visible ? <CustomHydrationContent {...rest} /> : null}
    </Modal>
  );
}
