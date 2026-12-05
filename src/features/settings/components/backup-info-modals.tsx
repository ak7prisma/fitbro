import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { BottomSheetModal } from '@/components/ui/bottom-sheet-modal';
import { Button } from '@/components/ui/button';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { Input } from '@/components/ui/input';

import type { InfoModalTopic } from '../settings.types';

const INFO_CONTENT: Record<InfoModalTopic, { title: string; body: string[] }> = {
  about: {
    title: 'About Fitbro',
    body: [
      'Fitbro adalah aplikasi yang dirancang untuk membantu pengguna dalam menjalani dan memantau perjalanan kebugaran mereka. Melalui satu aplikasi, pengguna dapat mencatat aktivitas gym, memantau nutrisi, melihat perkembangan tubuh, serta memperhatikan kualitas tidur dan pemulihan.',
      'Fitbro juga dilengkapi dengan AI Assistant yang membantu memberikan estimasi nutrisi, mengevaluasi hasil latihan, dan memberikan rekomendasi berdasarkan data aktivitas pengguna.',
      'Dengan Fitbro, proses menjaga kebugaran menjadi lebih terarah, terorganisir, dan mudah dipantau. Kami percaya bahwa setiap progres memiliki arti, dan Fitbro hadir untuk membantu kamu memahami setiap langkah dalam perjalanan tersebut.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Fitbro menghargai privasi dan keamanan data setiap penggunanya. Kebijakan ini menjelaskan bagaimana informasi digunakan dan dikelola selama kamu menggunakan aplikasi Fitbro.',
      '1. Data yang Dikumpulkan\nFitbro dapat menyimpan informasi yang kamu masukkan, seperti berat badan, aktivitas latihan, riwayat nutrisi, foto makanan, kualitas tidur, hidrasi, dan catatan perkembangan tubuh.',
      '2. Penggunaan Data\nData yang tersimpan digunakan untuk menampilkan riwayat aktivitas, menghitung perkembangan, memberikan evaluasi, serta membantu AI Assistant menghasilkan rekomendasi yang sesuai dengan data pengguna.',
      '3. Foto dan AI Assistant\nFoto makanan hanya dikirim untuk dianalisis ketika pengguna memilih dan mengirimkannya. Hasil analisis AI bersifat estimasi dan dapat diperiksa atau diperbaiki oleh pengguna.',
      '4. Penyimpanan Data\nFitbro menggunakan penyimpanan lokal dan database cloud untuk mendukung pencatatan serta sinkronisasi data ketika perangkat kembali terhubung ke internet.',
      '5. Keamanan Data\nKami berupaya menjaga keamanan informasi pengguna melalui pengelolaan akses dan perlindungan data. Namun, tidak ada sistem digital yang dapat menjamin keamanan secara mutlak.',
      '6. Penghapusan Data\nPengguna dapat mengelola dan menghapus data yang tersimpan melalui fitur yang tersedia di aplikasi.',
      'Dengan menggunakan Fitbro, kamu memahami bagaimana data digunakan untuk mendukung fitur dan layanan aplikasi.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      '1. Penggunaan Aplikasi\nFitbro dibuat untuk membantu pengguna mencatat dan memantau aktivitas kebugaran, nutrisi, latihan, serta pemulihan tubuh.',
      '2. Akurasi Informasi\nPengguna bertanggung jawab atas data yang dimasukkan ke dalam aplikasi. Hasil estimasi makanan, kalori, dan rekomendasi AI tidak selalu sepenuhnya akurat.',
      '3. Rekomendasi AI\nInformasi dan rekomendasi yang diberikan AI hanya bersifat sebagai panduan umum, bukan pengganti saran dari dokter, ahli gizi, atau tenaga profesional.',
      '4. Tanggung Jawab Pengguna\nPengguna diharapkan menggunakan aplikasi secara bijak dan tidak menjadikan rekomendasi aplikasi sebagai satu-satunya dasar dalam mengambil keputusan terkait kesehatan dan latihan.',
      '5. Penggunaan yang Wajar\nPengguna tidak diperbolehkan menyalahgunakan fitur aplikasi, mengganggu sistem, atau melakukan tindakan yang dapat merugikan pengguna lain maupun pengelola aplikasi.',
      '6. Perubahan Ketentuan\nKetentuan penggunaan dapat diperbarui sewaktu-waktu mengikuti perkembangan fitur dan kebutuhan aplikasi.',
      'Dengan menggunakan Fitbro, kamu menyetujui seluruh ketentuan yang telah dijelaskan di atas.',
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
  return (
    <ConfirmModal
      visible={visible}
      variant="destructive"
      title="Keluar dari akun?"
      description="Data log latihan, nutrisi, dan recovery Anda tetap tersimpan di cloud dan akan dimuat ulang saat masuk kembali."
      confirmLabel="Ya, Log out"
      onCancel={onClose}
      onConfirm={onConfirm}
    />
  );
}
