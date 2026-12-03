import { router } from 'expo-router';
import {
  AlertCircle,
  CalendarClock,
  ChevronLeft,
  CircleCheck,
  CircleX,
  Dumbbell,
  Info,
  Moon,
  RefreshCw,
  Send,
} from 'lucide-react-native';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SegmentedControl } from '@/components/ui/segmented';
import type { AiChatMessageRecord, AiEvaluationRecord } from '@/core/store/seedData';
import { useFitBroStore } from '@/core/store/useFitBroStore';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

function AssistantAvatar() {
  return (
    <View className="h-7 w-7 items-center justify-center rounded-full bg-primary/20">
      <Text className="text-xs font-bold text-primary-light">F</Text>
    </View>
  );
}

function ProposalCard({
  message,
  onRespond,
}: {
  message: AiChatMessageRecord;
  onRespond: (decision: 'approved' | 'rejected') => void;
}) {
  const proposal = message.proposal;
  if (!proposal) return null;

  if (proposal.status !== 'pending') {
    const applied = proposal.status === 'approved';
    return (
      <Card className="mt-3 p-3.5">
        <View className="flex-row items-center gap-2">
          {applied ? (
            <CircleCheck size={18} color={Tone.workout} strokeWidth={2} />
          ) : (
            <CircleX size={18} color={Tone.destructive} strokeWidth={2} />
          )}
          <Text className="text-sm font-medium text-foreground">
            {applied ? 'Perubahan diterapkan ke jadwal' : 'Usulan ditolak'}
          </Text>
        </View>
        <Text className="mt-1.5 text-xs leading-4 text-muted-foreground">
          {applied
            ? `${proposal.moveSplitName} dipindah ke ${proposal.moveToDate} dan ${proposal.restDate} diset menjadi hari istirahat.`
            : 'Jadwal tidak berubah. Kamu bisa minta usulan lain kapan saja.'}
        </Text>
      </Card>
    );
  }

  return (
    <Card className="mt-3 p-3.5">
      <View className="flex-row items-center gap-2">
        <CalendarClock size={16} color={Tone.primaryLight} strokeWidth={2} />
        <Text className="text-sm font-semibold text-foreground">{proposal.title}</Text>
      </View>

      <View className="mt-3 gap-2.5">
        <View className="flex-row items-center gap-2">
          <Dumbbell size={15} color={Tone.mutedForeground} strokeWidth={2} />
          <Text className="flex-1 text-xs text-muted-foreground">{proposal.moveSplitName}</Text>
          <Text className="text-xs font-medium text-foreground">
            {proposal.moveFromDate} ke {proposal.moveToDate}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Moon size={15} color={Tone.mutedForeground} strokeWidth={2} />
          <Text className="flex-1 text-xs text-muted-foreground">Tambah istirahat</Text>
          <Text className="text-xs font-medium text-foreground">{proposal.restDate}</Text>
        </View>
      </View>

      <View className="mt-3 flex-row items-start gap-1.5 rounded-lg bg-secondary/60 px-2.5 py-2">
        <Info size={13} color={Tone.mutedForeground} strokeWidth={2} />
        <Text className="flex-1 text-2xs leading-4 text-muted-foreground">
          Jadwal tidak berubah sebelum kamu setuju.
        </Text>
      </View>

      <View className="mt-3 flex-row gap-2">
        <Button
          label="Terapkan Perubahan"
          className="flex-1"
          onPress={() => onRespond('approved')}
        />
        <Button
          label="Tolak"
          variant="outline"
          className="px-4"
          onPress={() => onRespond('rejected')}
        />
      </View>
    </Card>
  );
}

function EvaluationView({
  evaluations,
  onRefresh,
}: {
  evaluations: AiEvaluationRecord[];
  onRefresh: (evalType: AiEvaluationRecord['evalType']) => void;
}) {
  const [selectedType, setSelectedType] = useState<AiEvaluationRecord['evalType']>('daily');
  const activeEval =
    evaluations.find((ev) => ev.evalType === selectedType) ?? evaluations[0] ?? null;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 }}>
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

      {activeEval ? (
        <Card className="mt-4 p-4">
          <View className="flex-row items-center justify-between gap-2">
            <View>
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
            className="mt-4 rounded-xl"
            onPress={() => onRefresh(activeEval.evalType)}>
            <RefreshCw
              size={15}
              color={activeEval.isStale ? Tone.white : Tone.foreground}
              strokeWidth={2}
            />
            <Text
              className={cn(
                'text-sm font-semibold',
                activeEval.isStale ? 'text-primary-foreground' : 'text-foreground'
              )}>
              {activeEval.isStale ? 'Perbarui Evaluasi' : 'Segarkan Snapshot Lokal'}
            </Text>
          </Button>
        </Card>
      ) : null}
    </ScrollView>
  );
}

export default function AiHubScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [hubTab, setHubTab] = useState<'chat' | 'eval'>('chat');
  const [draft, setDraft] = useState('');

  const selectedDate = useFitBroStore((s) => s.selectedDate);
  const mealItems = useFitBroStore((s) => s.mealItems);
  const aiEvaluations = useFitBroStore((s) => s.aiEvaluations);
  const messages = useFitBroStore((s) => s.aiChatMessages);
  const refreshAiEvaluation = useFitBroStore((s) => s.refreshAiEvaluation);
  const sendAiChatMessage = useFitBroStore((s) => s.sendAiChatMessage);
  const respondToChatProposal = useFitBroStore((s) => s.respondToChatProposal);

  const canSend = draft.trim().length > 0;

  const contextSummary = useMemo(() => {
    const dayCalories = mealItems
      .filter((m) => m.localDate === selectedDate && m.deletedAt === null)
      .reduce((sum, m) => sum + (m.calories ?? 0), 0);
    return `${selectedDate}: ${dayCalories} kcal`;
  }, [mealItems, selectedDate]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    sendAiChatMessage(text, contextSummary);
    setDraft('');
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View
        className="border-b border-border/60 px-3 pb-3"
        style={{ paddingTop: insets.top + 8 }}>
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kembali"
              hitSlop={10}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              className="h-10 w-10 items-center justify-center rounded-full active:bg-white/5">
              <ChevronLeft size={22} color={Tone.foreground} strokeWidth={2} />
            </Pressable>
            <Text className="text-lg font-semibold text-foreground">FitBro AI</Text>
          </View>

          <View className="mr-1 flex-row items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1">
            <View className="h-1.5 w-1.5 rounded-full bg-workout" />
            <Text className="text-2xs font-semibold text-muted-foreground">Konteks 14D</Text>
          </View>
        </View>

        <SegmentedControl
          options={[
            { value: 'chat', label: 'AI Chat' },
            { value: 'eval', label: 'Evaluasi Berkala' },
          ]}
          value={hubTab}
          onChange={(value) => setHubTab(value as 'chat' | 'eval')}
          className="mt-3"
          accessibilityLabel="Mode AI Hub"
        />
      </View>

      {hubTab === 'eval' ? (
        <EvaluationView evaluations={aiEvaluations} onRefresh={refreshAiEvaluation} />
      ) : (
        <>
          <ScrollView
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 }}>
            {messages.map((message) =>
              message.role === 'user' ? (
                <View key={message.id} className="mt-4 flex-row justify-end">
                  <View className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5">
                    <Text className="text-sm leading-5 text-primary-foreground">
                      {message.text}
                    </Text>
                  </View>
                </View>
              ) : (
                <View key={message.id} className="mt-4 flex-row gap-2.5">
                  <AssistantAvatar />
                  <View className="flex-1">
                    <View className="rounded-2xl rounded-tl-md border border-border bg-card px-3.5 py-2.5">
                      <Text className="text-sm leading-5 text-foreground">{message.text}</Text>
                    </View>

                    {message.refs ? (
                      <View className="mt-2">
                        <Text className="text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Data dirujuk
                        </Text>
                        <View className="mt-1.5 flex-row flex-wrap gap-1.5">
                          {message.refs.map((ref) => (
                            <View
                              key={ref}
                              className="rounded-full border border-border bg-card px-2.5 py-1">
                              <Text className="text-2xs text-muted-foreground">{ref}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    ) : null}

                    {message.proposal ? (
                      <ProposalCard
                        message={message}
                        onRespond={(decision) => respondToChatProposal(message.id, decision)}
                      />
                    ) : null}
                  </View>
                </View>
              )
            )}
          </ScrollView>

          <View
            className="border-t border-border/60 bg-background px-4 pt-3"
            style={{ paddingBottom: insets.bottom + 12 }}>
            <View className="flex-row items-end gap-2">
              <View className="flex-1 rounded-2xl border border-border bg-card px-3.5 py-2.5">
                <TextInput
                  value={draft}
                  onChangeText={setDraft}
                  placeholder="Tanya soal latihan, nutrisi, recovery..."
                  placeholderTextColor={Tone.mutedForeground}
                  multiline
                  accessibilityLabel="Pesan untuk FitBro AI"
                  className="max-h-24 text-sm text-foreground"
                  style={{ minHeight: 22 }}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Kirim pesan"
                accessibilityState={{ disabled: !canSend }}
                disabled={!canSend}
                onPress={send}
                className={cn(
                  'h-11 w-11 items-center justify-center rounded-full active:opacity-80',
                  canSend ? 'bg-primary' : 'bg-secondary'
                )}>
                <Send
                  size={18}
                  color={canSend ? Tone.white : Tone.mutedForeground}
                  strokeWidth={2}
                />
              </Pressable>
            </View>
            <Text className="mt-2 text-center text-2xs text-muted-foreground">
              Gemini 2.5 Pro memakai ringkasan data teragregasi ({contextSummary})
            </Text>
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}
