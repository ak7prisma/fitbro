import { ChevronLeft, Send, Sparkles, X } from 'lucide-react-native';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
import { SegmentedControl } from '@/components/ui/segmented';
import { useFitBroStore } from '@/core/store/useFitBroStore';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import { AiEvaluationView } from './ai-evaluation-view';
import { AiProposalCard } from './ai-proposal-card';

type AiHubContentProps = {
  variant?: 'modal' | 'screen';
  onClose: () => void;
};

function AssistantAvatar() {
  return (
    <View className="h-7 w-7 items-center justify-center rounded-full bg-primary/20">
      <Text className="text-xs font-bold text-primary-light">F</Text>
    </View>
  );
}

export function AiHubContent({ variant = 'modal', onClose }: AiHubContentProps) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [hubTab, setHubTab] = useState<'chat' | 'eval'>('chat');
  const [draft, setDraft] = useState('');

  const selectedDate = useFitBroStore((s) => s.selectedDate);
  const mealItems = useFitBroStore((s) => s.mealItems);
  const aiEvaluations = useFitBroStore((s) => s.aiEvaluations);
  const messages = useFitBroStore((s) => s.aiChatMessages);
  const aiLoading = useFitBroStore((s) => s.aiLoading);
  const aiError = useFitBroStore((s) => s.aiError);
  const clearAiError = useFitBroStore((s) => s.clearAiError);
  const refreshAiEvaluationWithGemini = useFitBroStore((s) => s.refreshAiEvaluationWithGemini);
  const sendAiChatWithGemini = useFitBroStore((s) => s.sendAiChatWithGemini);
  const respondToChatProposal = useFitBroStore((s) => s.respondToChatProposal);

  const canSend = draft.trim().length > 0 && !aiLoading;

  const contextSummary = useMemo(() => {
    const dayCalories = mealItems
      .filter((m) => m.localDate === selectedDate && m.deletedAt === null)
      .reduce((sum, m) => sum + (m.calories ?? 0), 0);
    return `${selectedDate}: ${dayCalories} kcal`;
  }, [mealItems, selectedDate]);

  const send = () => {
    const text = draft.trim();
    if (!text || aiLoading) return;
    setDraft('');
    void sendAiChatWithGemini(text);
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  const isModal = variant === 'modal';
  const bottomFooterPadding = isModal ? 4 : Math.max(insets.bottom, 14);

  return (
    <View className="flex-1 bg-background">
      <View
        className={cn('border-b border-border/60 pb-3', isModal ? '' : 'px-4')}
        style={{ paddingTop: isModal ? 0 : insets.top + 8 }}>
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            {!isModal ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Kembali"
                hitSlop={10}
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full active:bg-white/5">
                <ChevronLeft size={22} color={Tone.foreground} strokeWidth={2} />
              </Pressable>
            ) : (
              <View className="h-8 w-8 items-center justify-center rounded-full bg-primary/15">
                <Sparkles size={16} color={Tone.primaryLight} strokeWidth={2} />
              </View>
            )}
            <Text className="text-lg font-semibold text-foreground">FitBro AI</Text>
          </View>

          <View className="flex-row items-center gap-2">
            <View className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1">
              <View className="h-1.5 w-1.5 rounded-full bg-workout" />
              <Text className="text-2xs font-semibold text-muted-foreground">Gemini Lokal</Text>
            </View>

            {isModal ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tutup FitBro AI"
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full border border-border bg-card active:opacity-80">
                <X size={18} color={Tone.foreground} strokeWidth={2} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <SegmentedControl
          options={[
            { value: 'chat', label: 'AI Chat' },
            { value: 'eval', label: 'Evaluasi Berkala' },
          ]}
          value={hubTab}
          onChange={(value) => {
            clearAiError();
            setHubTab(value as 'chat' | 'eval');
          }}
          className="mt-3"
          accessibilityLabel="Mode AI Hub"
        />
      </View>

      {hubTab === 'eval' ? (
        <AiEvaluationView
          evaluations={aiEvaluations}
          loading={aiLoading}
          error={aiError}
          bottomPadding={bottomFooterPadding + 16}
          onRefresh={(evalType) => void refreshAiEvaluationWithGemini(evalType)}
        />
      ) : (
        <>
          <ScrollView
            ref={scrollRef}
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
            contentContainerStyle={{
              paddingHorizontal: isModal ? 0 : 16,
              paddingTop: 12,
              paddingBottom: 20,
            }}>
            {messages.length === 0 ? (
              <Card className="mt-2 p-4">
                <Text className="text-sm font-semibold text-foreground">
                  Tanya FitBro AI (Gemini 2.5 Pro)
                </Text>
                <Text className="mt-1.5 text-xs leading-5 text-muted-foreground">
                  Tanyakan soal progres beban, korelasi tidur dan repetisi, atau minta usulan
                  penyesuaian jadwal berdasarkan data tercatat Anda.
                </Text>
              </Card>
            ) : null}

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

                    {message.refs && message.refs.length > 0 ? (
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
                      <AiProposalCard
                        message={message}
                        onRespond={(decision) => respondToChatProposal(message.id, decision)}
                      />
                    ) : null}
                  </View>
                </View>
              )
            )}

            {aiLoading ? (
              <View className="mt-4 flex-row items-center gap-2.5">
                <AssistantAvatar />
                <View className="flex-row items-center gap-2 rounded-2xl border border-border bg-card px-3.5 py-2.5">
                  <ActivityIndicator size="small" color={Tone.primaryLight} />
                  <Text className="text-xs text-muted-foreground">
                    Gemini 2.5 Pro sedang menganalisis...
                  </Text>
                </View>
              </View>
            ) : null}

            {aiError ? (
              <View className="mt-3 flex-row items-center justify-between gap-2 rounded-xl border border-red-500/35 bg-destructive/20 px-3 py-2.5">
                <Text className="flex-1 text-xs text-red-300">{aiError}</Text>
                <Pressable accessibilityRole="button" onPress={clearAiError} className="px-2 py-1">
                  <Text className="text-xs font-semibold text-primary-light">Tutup</Text>
                </Pressable>
              </View>
            ) : null}
          </ScrollView>

          <View
            className={cn('border-t border-border/60 bg-background pt-3', isModal ? '' : 'px-4')}
            style={{ paddingBottom: bottomFooterPadding }}>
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
    </View>
  );
}
