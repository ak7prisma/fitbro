import { router } from 'expo-router';
import {
  CalendarClock,
  ChevronLeft,
  CircleCheck,
  CircleX,
  Dumbbell,
  Info,
  Moon,
  Send,
} from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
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
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

type ChatMessage =
  | { id: string; role: 'user'; text: string }
  | { id: string; role: 'assistant'; text: string; refs?: string[]; proposal?: boolean };

const INITIAL_MESSAGES: ChatMessage[] = [
  { id: 'm1', role: 'user', text: 'Kenapa reps squat saya turun minggu ini?' },
  {
    id: 'm2',
    role: 'assistant',
    text: 'Reps squat turun dari 6 ke 5 di dua sesi terakhir. Keduanya terjadi setelah malam dengan tidur di bawah 6 jam.',
    refs: ['Tidur Kam: 5j 40m', 'Squat 100 kg: 6 ke 5 reps'],
  },
  { id: 'm3', role: 'user', text: 'Bisa bantu atur ulang jadwal leg day?' },
  {
    id: 'm4',
    role: 'assistant',
    text: 'Bisa. Tidurmu di bawah target tiga malam terakhir, jadi saya usulkan satu malam istirahat sebelum leg day.',
    proposal: true,
  },
];

function AssistantAvatar() {
  return (
    <View className="h-7 w-7 items-center justify-center rounded-full bg-primary/20">
      <Text className="text-xs font-bold text-primary-light">F</Text>
    </View>
  );
}

function ProposalCard() {
  const [decision, setDecision] = useState<'pending' | 'applied' | 'rejected'>('pending');

  if (decision !== 'pending') {
    const applied = decision === 'applied';
    return (
      <Card className="mt-3 p-3.5">
        <View className="flex-row items-center gap-2">
          {applied ? (
            <CircleCheck size={18} color={Tone.workout} strokeWidth={2} />
          ) : (
            <CircleX size={18} color={Tone.destructive} strokeWidth={2} />
          )}
          <Text className="text-sm font-medium text-foreground">
            {applied ? 'Perubahan diterapkan' : 'Usulan ditolak'}
          </Text>
        </View>
        <Text className="mt-1.5 text-xs leading-4 text-muted-foreground">
          {applied
            ? 'Leg day dipindah ke Sabtu 28 Nov dan Rabu 25 Nov jadi hari istirahat.'
            : 'Jadwal tidak berubah. Kamu bisa minta usulan lain kapan saja.'}
        </Text>
      </Card>
    );
  }

  return (
    <Card className="mt-3 p-3.5">
      <View className="flex-row items-center gap-2">
        <CalendarClock size={16} color={Tone.primaryLight} strokeWidth={2} />
        <Text className="text-sm font-semibold text-foreground">Usulan perubahan jadwal</Text>
      </View>

      <View className="mt-3 gap-2.5">
        <View className="flex-row items-center gap-2">
          <Dumbbell size={15} color={Tone.mutedForeground} strokeWidth={2} />
          <Text className="flex-1 text-xs text-muted-foreground">Legs</Text>
          <Text className="text-xs font-medium text-foreground">
            Kam 26 Nov ke Sab 28 Nov
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <Moon size={15} color={Tone.mutedForeground} strokeWidth={2} />
          <Text className="flex-1 text-xs text-muted-foreground">Tambah istirahat</Text>
          <Text className="text-xs font-medium text-foreground">Rab 25 Nov</Text>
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
          onPress={() => setDecision('applied')}
        />
        <Button
          label="Tolak"
          variant="outline"
          className="px-4"
          onPress={() => setDecision('rejected')}
        />
      </View>
    </Card>
  );
}

export default function AiChatScreen() {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState('');
  const canSend = draft.trim().length > 0;

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    const stamp = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: `user-${stamp}`, role: 'user', text },
      {
        id: `assistant-${stamp}`,
        role: 'assistant',
        text: 'Pratinjau lokal aktif. Balasan AI akan muncul di sini setelah Edge Function ai-chat tersambung.',
      },
    ]);
    setDraft('');
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View
        className="flex-row items-center justify-between border-b border-border/60 px-3 pb-3"
        style={{ paddingTop: insets.top + 8 }}>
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

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 }}>
        {messages.map((message) =>
          message.role === 'user' ? (
            <View key={message.id} className="mt-4 flex-row justify-end">
              <View className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5">
                <Text className="text-sm leading-5 text-primary-foreground">{message.text}</Text>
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

                {message.proposal ? <ProposalCard /> : null}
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
              color={canSend ? '#FFFFFF' : Tone.mutedForeground}
              strokeWidth={2}
            />
          </Pressable>
        </View>
        <Text className="mt-2 text-center text-2xs text-muted-foreground">
          Gemini 2.5 Pro memakai ringkasan data 7 hari
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}
