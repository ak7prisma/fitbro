import { useState } from 'react';
import { Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type CustomHydrationModalProps = {
  visible: boolean;
  onClose: () => void;
  onConfirm: (amountMl: number) => void;
};

function CustomHydrationContent({
  onClose,
  onConfirm,
}: Omit<CustomHydrationModalProps, 'visible'>) {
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
    <>
      <Text className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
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
    </>
  );
}

export function CustomHydrationModal({ visible, ...rest }: CustomHydrationModalProps) {
  return (
    <BottomSheetModal
      visible={visible}
      onClose={rest.onClose}
      title="Tambah hidrasi"
      closeAccessibilityLabel="Tutup dialog hidrasi">
      {visible ? <CustomHydrationContent {...rest} /> : null}
    </BottomSheetModal>
  );
}
