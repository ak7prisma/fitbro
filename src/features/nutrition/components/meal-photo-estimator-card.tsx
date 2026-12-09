import { Camera, Image as ImageIcon, Info, ScanLine } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Image, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton, SkeletonText } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/sonner';
import { Tone } from '@/theme/tokens';

export type MealAiEstimateMeta = {
  confidence: string;
  rangeLabel: string;
  limitationsNote: string;
  baselineCalories: string;
  baselineProtein: string;
  baselineCarbs: string;
  baselineFat: string;
};

type MealPhotoEstimatorCardProps = {
  localPhotoUri: string | null;
  isReadOnly: boolean;
  photoStatusMsg: string | null;
  aiLoading: boolean;
  aiError: string | null;
  aiPreviewGenerated: boolean;
  aiMeta: MealAiEstimateMeta | null;
  onPickPhoto: (source: 'camera' | 'library') => void;
  onRequestAiPreview: () => void;
};

export function MealPhotoEstimatorCard({
  localPhotoUri,
  isReadOnly,
  photoStatusMsg,
  aiLoading,
  aiError,
  aiPreviewGenerated,
  aiMeta,
  onPickPhoto,
  onRequestAiPreview,
}: MealPhotoEstimatorCardProps) {
  const lastStatusRef = useRef<string | null>(null);
  const lastErrorRef = useRef<string | null>(null);

  useEffect(() => {
    if (photoStatusMsg && photoStatusMsg !== lastStatusRef.current) {
      lastStatusRef.current = photoStatusMsg;
      toast.info(photoStatusMsg);
    } else if (!photoStatusMsg) {
      lastStatusRef.current = null;
    }
  }, [photoStatusMsg]);

  useEffect(() => {
    if (aiError && aiError !== lastErrorRef.current) {
      lastErrorRef.current = aiError;
      toast.error(aiError);
    } else if (!aiError) {
      lastErrorRef.current = null;
    }
  }, [aiError]);

  return (
    <Card className="mb-4 p-4">
      {localPhotoUri ? (
        <Image
          source={{ uri: localPhotoUri }}
          className="h-36 w-full rounded-xl border border-border"
          resizeMode="cover"
          accessibilityLabel="Pratinjau foto makanan"
        />
      ) : (
        <View className="items-center rounded-xl border border-dashed border-border bg-secondary/35 py-5">
          <Camera size={24} color={Tone.mutedForeground} strokeWidth={2} />
          <Text className="mt-2 px-4 text-center text-xs text-muted-foreground">
            Foto disimpan lokal. Analisis Gemini Vision bersifat opt-in dan butuh internet.
          </Text>
        </View>
      )}

      {!isReadOnly ? (
        <View className="mt-3 flex-row gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-h-[44px] flex-1 rounded-xl"
            onPress={() => onPickPhoto('camera')}>
            <Camera size={14} color={Tone.foreground} strokeWidth={2} />
            <Text className="text-xs font-semibold text-foreground">Kamera</Text>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="min-h-[44px] flex-1 rounded-xl"
            onPress={() => onPickPhoto('library')}>
            <ImageIcon size={14} color={Tone.foreground} strokeWidth={2} />
            <Text className="text-xs font-semibold text-foreground">Galeri</Text>
          </Button>
        </View>
      ) : null}

      {!isReadOnly ? (
        <Button
          size="default"
          disabled={aiLoading}
          className="mt-3 rounded-xl"
          onPress={onRequestAiPreview}>
          {aiLoading ? (
            <ActivityIndicator size="small" color={Tone.white} />
          ) : (
            <ScanLine size={16} color={Tone.white} strokeWidth={2} />
          )}
          <Text className="text-sm font-semibold text-primary-foreground">
            {aiLoading
              ? 'Menganalisis dengan Gemini...'
              : aiPreviewGenerated
                ? 'Analisis Ulang (Gemini)'
                : aiError
                  ? 'Coba Lagi Analisis'
                  : 'Analisis dengan Gemini (butuh internet)'}
          </Text>
        </Button>
      ) : null}

      {aiLoading ? (
        <View className="mt-3 gap-2 rounded-xl border border-primary/25 bg-primary-soft/50 p-3">
          <View className="flex-row items-center justify-between gap-2">
            <Skeleton width="55%" height={11} radius={5} />
            <Skeleton width={48} height={10} radius={5} />
          </View>
          <SkeletonText lines={2} lineHeight={9} gap={6} />
        </View>
      ) : null}

      {aiPreviewGenerated ? (
        <View className="mt-3 rounded-xl border border-primary/35 bg-primary-soft/75 p-3">
          <View className="flex-row items-center gap-2">
            <ScanLine size={15} color={Tone.primaryLight} strokeWidth={2} />
            <Text className="text-xs font-semibold text-foreground">
              Estimasi Gemini Vision + TKPI: cek sebelum simpan
            </Text>
          </View>
          <Text className="mt-1 text-2xs text-muted-foreground">
            {aiMeta?.rangeLabel ?? 'Hasil analisis'} · Keyakinan:{' '}
            {aiMeta?.confidence ?? 'Sedang'}
          </Text>
          <View className="mt-2 flex-row items-center gap-1.5">
            <Info size={13} color={Tone.primaryLight} strokeWidth={2} />
            <Text className="flex-1 text-2xs text-muted-foreground">
              {aiMeta?.limitationsNote ??
                'Foto dikirim hanya saat Anda menekan analisis. Koreksi nama, gram, dan nilai gizi sebelum menyimpan.'}
            </Text>
          </View>
        </View>
      ) : null}
    </Card>
  );
}
