import { useState } from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import type { InfoModalTopic } from '../settings.types';

const INFO_CONTENT: Record<InfoModalTopic, { title: string; body: string[] }> = {
  about: {
    title: 'About FitBro',
    body: [
      'FitBro v1.0 adalah aplikasi pencatat gym, nutrisi, postur, dan recovery berbasis offline-first untuk Android.',
      'Perhitungan kalori, volume set, personal record, dan progressive overload dijalankan secara deterministik di perangkat.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Data log harian Anda disimpan secara lokal di perangkat dan disinkronkan ke akun privat Anda.',
      'Foto makanan hanya dikirim untuk estimasi AI ketika Anda menekan tombol analisis secara eksplisit.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      'FitBro berfungsi sebagai alat bantu pencatatan kebugaran dan nutrisi, bukan pengganti saran atau diagnosis medis profesional.',
      'Pengguna bertanggung jawab penuh atas penyesuaian beban latihan dan kondisi fisik masing-masing.',
    ],
  },
};

export function BackupRestoreModal({
  visible,
  backupJsonPreview,
  onClose,
  onShareBackup,
  onExportCsv,
  onRestoreJson,
}: {
  visible: boolean;
  backupJsonPreview: string;
  onClose: () => void;
  onShareBackup: () => void;
  onExportCsv: () => void;
  onRestoreJson: (raw: string) => { ok: boolean; error?: string };
}) {
  const [restoreText, setRestoreText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Backup & Export Data"
      closeAccessibilityLabel="Tutup backup data"
      maxHeight="88%">
      <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
        <Text className="text-xs leading-5 text-muted-foreground">
          Ekspor riwayat lokal sebagai CSV atau cadangkan seluruh profil & log ke JSON
          (schema_version 1).
        </Text>

        <View className="mt-3 flex-row gap-2.5">
          <Button
            variant="outline"
            size="default"
            label="Ekspor CSV"
            className="flex-1 rounded-xl"
            onPress={onExportCsv}
          />
          <Button
            size="default"
            label="Backup JSON"
            className="flex-1 rounded-xl"
            onPress={onShareBackup}
          />
        </View>

        <Text className="mt-4 text-xs font-semibold text-muted-foreground">
          Restore dari JSON Backup
        </Text>
        <Input
          value={restoreText}
          onChangeText={setRestoreText}
          placeholder={backupJsonPreview.slice(0, 80)}
          multiline
          accessibilityLabel="Tempel JSON backup untuk dipulihkan"
          className="mt-2 min-h-[88px]"
        />
        {feedback ? <Text className="mt-1.5 text-xs text-primary-light">{feedback}</Text> : null}

        <Button
          variant="secondary"
          size="default"
          label="Validasi & Pulihkan JSON"
          className="mt-3 rounded-xl"
          onPress={() => {
            const res = onRestoreJson(restoreText);
            setFeedback(
              res.ok ? 'Backup JSON berhasil divalidasi dan dipulihkan.' : (res.error ?? 'Gagal')
            );
          }}
        />
      </ScrollView>
    </BottomSheetModal>
  );
}

export function InfoModal({
  topic,
  onClose,
}: {
  topic: InfoModalTopic | null;
  onClose: () => void;
}) {
  const content = topic ? INFO_CONTENT[topic] : null;

  return (
    <BottomSheetModal
      visible={topic !== null}
      onClose={onClose}
      title={content?.title}
      closeAccessibilityLabel="Tutup informasi">
      {content ? (
        <>
          <ScrollView showsVerticalScrollIndicator={false} className="mt-3 max-h-64">
            <View className="gap-3 pb-2">
              {content.body.map((paragraph) => (
                <Text key={paragraph} className="text-sm leading-6 text-muted-foreground">
                  {paragraph}
                </Text>
              ))}
            </View>
          </ScrollView>
          <Button size="lg" label="Tutup" className="mt-4 rounded-xl" onPress={onClose} />
        </>
      ) : null}
    </BottomSheetModal>
  );
}

export function LogoutConfirmModal({
  visible,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/75 px-5">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          className="w-full max-w-md rounded-2xl border border-border bg-card p-5">
          <Text className="text-lg font-bold text-foreground">Reset sesi lokal?</Text>
          <Text className="mt-2 text-sm leading-5 text-muted-foreground">
            Pastikan Anda sudah melakukan Backup JSON sebelum mereset seluruh data lokal ke kondisi
            awal.
          </Text>

          <View className="mt-5 flex-row gap-3">
            <Button
              variant="outline"
              size="default"
              label="Batal"
              className="flex-1 rounded-xl"
              onPress={onClose}
            />
            <Button
              variant="destructive"
              size="default"
              label="Ya, Reset Data"
              className="flex-1 rounded-xl"
              onPress={onConfirm}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
