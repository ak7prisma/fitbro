import { AlertCircle, RefreshCw } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SegmentedControl } from '@/components/ui/segmented';
import type { AiEvaluationRecord } from '@/core/store/seedData';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

export function AiEvaluationView({
  evaluations,
  loading,
  error,
  bottomPadding,
  onRefresh,
}: {
  evaluations: AiEvaluationRecord[];
  loading: boolean;
  error: string | null;
  bottomPadding: number;
  onRefresh: (evalType: AiEvaluationRecord['evalType']) => void;
}) {
  const [selectedType, setSelectedType] = useState<AiEvaluationRecord['evalType']>('daily');
  const activeEval = evaluations.find((ev) => ev.evalType === selectedType) ?? null;

  return (
    <ScrollView
      className="flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: bottomPadding,
      }}>
      <SegmentedControl
        options={[
          { value: 'daily', label: 'Harian' },
          { value: 'weekly', label: 'Mingguan (7D)' },
          { value: 'biweekly', label: '2 Minggu (14D)' },
        ]}
        value={selectedType}
        onChange={(v) => setSelectedType(v as AiEvaluationRecord['evalType'])}
        accessibilityLabel="Mode evaluasi AI"
      />

      {error ? (
        <View className="mt-3 flex-row items-center justify-between gap-2 rounded-xl border border-red-500/35 bg-destructive/20 px-3 py-2.5">
          <Text className="flex-1 text-xs text-red-300">{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onRefresh(selectedType)}
            className="px-2 py-1">
            <Text className="text-xs font-semibold text-primary-light">Coba Lagi</Text>
          </Pressable>
        </View>
      ) : null}

      {activeEval ? (
        <Card className="mt-4 p-4">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1">
              <Text className="text-2xs font-semibold uppercase tracking-wider text-primary-light">
                {activeEval.modelUsed} · {activeEval.periodStart} s.d. {activeEval.periodEnd}
              </Text>
              <Text className="mt-1 text-base font-bold text-foreground">Ringkasan Evaluasi</Text>
            </View>
            {activeEval.isStale ? (
              <View className="flex-row items-center gap-1 rounded-full bg-calorie/15 px-2.5 py-1">
                <AlertCircle size={12} color={Tone.calorie} strokeWidth={2} />
                <Text className="text-2xs font-semibold text-calorie">Perlu pembaruan</Text>
              </View>
            ) : null}
          </View>

          <Text className="mt-2.5 text-sm leading-5 text-foreground">{activeEval.summary}</Text>

          {activeEval.highlights.length > 0 ? (
            <>
              <Text className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Sorotan positif
              </Text>
              <View className="mt-1.5 gap-1">
                {activeEval.highlights.map((h) => (
                  <Text key={h} className="text-xs leading-5 text-workout">
                    • {h}
                  </Text>
                ))}
              </View>
            </>
          ) : null}

          {activeEval.concerns.length > 0 ? (
            <>
              <Text className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Area perhatian
              </Text>
              <View className="mt-1.5 gap-1">
                {activeEval.concerns.map((c) => (
                  <Text key={c} className="text-xs leading-5 text-calorie">
                    • {c}
                  </Text>
                ))}
              </View>
            </>
          ) : null}

          <Text className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Bukti data
          </Text>
          <View className="mt-1.5 flex-row flex-wrap gap-1.5">
            {activeEval.dataEvidence.map((ev) => (
              <View
                key={ev}
                className="rounded-full border border-border bg-secondary/60 px-2.5 py-1">
                <Text className="text-2xs text-foreground">{ev}</Text>
              </View>
            ))}
          </View>

          <Text className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Maksimal 3 prioritas berikutnya
          </Text>
          <View className="mt-2 gap-2">
            {activeEval.nextPriorities.slice(0, 3).map((priority, idx) => (
              <View
                key={priority}
                className="flex-row items-start gap-2 rounded-xl border border-border bg-background/60 p-3">
                <Text className="text-xs font-bold text-primary-light">{idx + 1}.</Text>
                <Text className="flex-1 text-xs leading-5 text-foreground">{priority}</Text>
              </View>
            ))}
          </View>

          <Button
            variant={activeEval.isStale ? 'default' : 'outline'}
            size="default"
            disabled={loading}
            className="mt-4 rounded-xl"
            onPress={() => onRefresh(selectedType)}>
            {loading ? (
              <ActivityIndicator size="small" color={Tone.primaryLight} />
            ) : (
              <RefreshCw
                size={15}
                color={activeEval.isStale ? Tone.white : Tone.foreground}
                strokeWidth={2}
              />
            )}
            <Text
              className={cn(
                'text-sm font-semibold',
                activeEval.isStale ? 'text-primary-foreground' : 'text-foreground'
              )}>
              {loading
                ? 'Menganalisis dengan Gemini...'
                : activeEval.isStale
                  ? 'Perbarui Evaluasi (Gemini)'
                  : 'Evaluasi Ulang dengan Gemini'}
            </Text>
          </Button>
        </Card>
      ) : (
        <Card className="mt-4 p-4">
          <Text className="text-base font-bold text-foreground">Belum ada evaluasi</Text>
          <Text className="mt-1.5 text-xs leading-5 text-muted-foreground">
            Kirim ringkasan metrik teragregasi ke{' '}
            {selectedType === 'biweekly' ? 'Gemini 2.5 Pro' : 'Gemini 2.5 Flash'} untuk evaluasi
            berbasis data catatan Anda.
          </Text>
          <Button
            size="default"
            disabled={loading}
            className="mt-4 rounded-xl"
            onPress={() => onRefresh(selectedType)}>
            {loading ? (
              <ActivityIndicator size="small" color={Tone.white} />
            ) : (
              <RefreshCw size={15} color={Tone.white} strokeWidth={2} />
            )}
            <Text className="text-sm font-semibold text-primary-foreground">
              {loading ? 'Menghubungi Gemini...' : 'Analisis dengan Gemini'}
            </Text>
          </Button>
        </Card>
      )}
    </ScrollView>
  );
}
