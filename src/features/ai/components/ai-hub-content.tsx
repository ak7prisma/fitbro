import { Bot, ChevronLeft, Send, Trash2, X } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmModal } from '@/components/ui/confirm-modal';
import { toast } from '@/components/ui/sonner';
import { useFitBroStore } from '@/core/store/useFitBroStore';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

import {
  AiChatMessageItem,
  AiGreetingBubble,
  AssistantAvatar,
} from './ai-chat-bubble';
import { TypingIndicator } from './typing-indicator';

type AiHubContentProps = {
  variant?: 'modal' | 'screen';
  onClose: () => void;
};

const QUICK_CHAT_PROMPTS: { id: string; label: string; prompt: string }[] = [
  {
    id: 'eval-daily',
    label: 'Evaluasi hari ini',
    prompt:
      'Tolong evaluasi kondisi harian saya hari ini berdasarkan data nutrisi, latihan, dan recovery yang tercatat.',
  },
  {
    id: 'eval-weekly',
    label: 'Evaluasi 7 hari',
    prompt:
      'Buat evaluasi mingguan 7 hari terakhir untuk latihan, kalori, protein, dan tidur saya.',
  },
  {
    id: 'eval-biweekly',
    label: 'Evaluasi 14 hari',
    prompt:
      'Bandingkan progres 14 hari terakhir dan berikan maksimal 3 prioritas utama berikutnya.',
  },
  {
    id: 'schedule-advice',
    label: 'Saran jadwal',
    prompt:
      'Apakah ada usulan penyesuaian jadwal latihan minggu ini berdasarkan kondisi recovery terakhir?',
  },
];

export function AiHubContent({ variant = 'modal', onClose }: AiHubContentProps) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [draft, setDraft] = useState('');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const messages = useFitBroStore((s) => s.aiChatMessages);
  const aiLoading = useFitBroStore((s) => s.aiLoading);
  const aiError = useFitBroStore((s) => s.aiError);
  const clearAiError = useFitBroStore((s) => s.clearAiError);
  const clearAiChat = useFitBroStore((s) => s.clearAiChat);
  const pruneExpiredAiChat = useFitBroStore((s) => s.pruneExpiredAiChat);
  const sendAiChatWithGemini = useFitBroStore((s) => s.sendAiChatWithGemini);
  const respondToChatProposal = useFitBroStore((s) => s.respondToChatProposal);

  const canSend = draft.trim().length > 0 && !aiLoading;

  useEffect(() => {
    pruneExpiredAiChat();
  }, [pruneExpiredAiChat]);

  useEffect(() => {
    if (!aiError) return;
    toast.error(aiError);
    clearAiError();
  }, [aiError, clearAiError]);

  const submitMessage = (rawText: string) => {
    const text = rawText.trim();
    if (!text || aiLoading) return;
    setDraft('');
    void sendAiChatWithGemini(text);
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  const isModal = variant === 'modal';
  const bottomFooterPadding = isModal ? 4 : Math.max(insets.bottom, 12);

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
            ) : null}
            <View className="h-8 w-8 items-center justify-center rounded-full bg-primary/15">
              <Bot size={17} color={Tone.primaryLight} strokeWidth={2} />
            </View>
            <Text className="text-lg font-semibold text-foreground">FitBro AI</Text>
          </View>

          <View className="flex-row items-center gap-2">
            {messages.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Bersihkan riwayat chat"
                disabled={aiLoading}
                onPress={() => setConfirmClearOpen(true)}
                className={cn(
                  'h-11 flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 active:opacity-80',
                  aiLoading ? 'opacity-50' : ''
                )}>
                <Trash2 size={15} color={Tone.mutedForeground} strokeWidth={2} />
                <Text className="text-xs font-medium text-muted-foreground">Clear</Text>
              </Pressable>
            ) : null}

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
      </View>

      <ScrollView
        ref={scrollRef}
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={{
          paddingHorizontal: isModal ? 0 : 16,
          paddingTop: 10,
          paddingBottom: 16,
        }}>
        <AiGreetingBubble />

        {messages.map((message) => (
          <AiChatMessageItem
            key={message.id}
            message={message}
            onRespondProposal={respondToChatProposal}
          />
        ))}

        {aiLoading ? (
          <View className="mt-3.5 flex-row items-center gap-2.5">
            <AssistantAvatar />
            <View className="rounded-2xl rounded-tl-sm border border-border bg-card px-4 py-2.5">
              <TypingIndicator />
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View
        className={cn('border-t border-border/60 bg-background pt-2.5', isModal ? '' : 'px-4')}
        style={{ paddingBottom: bottomFooterPadding }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 8, paddingBottom: 10 }}>
          {QUICK_CHAT_PROMPTS.map((chip) => (
            <Pressable
              key={chip.id}
              accessibilityRole="button"
              accessibilityLabel={`Quick chat ${chip.label}`}
              accessibilityState={{ disabled: aiLoading }}
              disabled={aiLoading}
              onPress={() => submitMessage(chip.prompt)}
              className={cn(
                'min-h-[34px] items-center justify-center rounded-full border border-border bg-card px-3 py-1.5',
                aiLoading ? 'opacity-50' : 'active:opacity-80'
              )}>
              <Text className="text-xs font-medium text-foreground">{chip.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View className="flex-row items-center gap-2">
          <View className="min-h-[44px] flex-1 justify-center rounded-2xl border border-border bg-card px-3.5 py-2">
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Ketik pertanyaan..."
              placeholderTextColor={Tone.mutedForeground}
              multiline
              textAlignVertical="center"
              accessibilityLabel="Pesan untuk FitBro AI"
              className="max-h-24 text-sm text-foreground"
              style={{ lineHeight: 20, paddingVertical: 0 }}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kirim pesan"
            accessibilityState={{ disabled: !canSend }}
            disabled={!canSend}
            onPress={() => submitMessage(draft)}
            className={cn(
              'h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-80',
              canSend ? 'bg-primary' : 'bg-secondary'
            )}>
            <Send
              size={18}
              color={canSend ? Tone.white : Tone.mutedForeground}
              strokeWidth={2}
            />
          </Pressable>
        </View>
      </View>

      <ConfirmModal
        visible={confirmClearOpen}
        variant="destructive"
        title="Bersihkan riwayat chat?"
        description="Semua pesan percakapan dengan FitBro AI akan dihapus dari sesi ini."
        confirmLabel="Ya, Bersihkan"
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearAiChat();
          setConfirmClearOpen(false);
          toast.success('Riwayat chat dibersihkan.');
        }}
      />
    </View>
  );
}
