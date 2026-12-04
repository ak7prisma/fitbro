import { Text, View } from 'react-native';

import type { AiChatMessageRecord } from '@/core/store/seedData';

import { AiProposalCard } from './ai-proposal-card';

export function AssistantAvatar() {
  return (
    <View className="h-7 w-7 items-center justify-center rounded-full bg-primary/20">
      <Text className="text-xs font-bold text-primary-light">F</Text>
    </View>
  );
}

export function AiGreetingBubble() {
  return (
    <View className="mt-2 flex-row gap-2.5">
      <AssistantAvatar />
      <View className="max-w-[85%] rounded-2xl rounded-tl-md border border-border bg-card px-3.5 py-2.5">
        <Text className="text-sm leading-5 text-foreground">
          Halo! Saya FitBro AI. Mau cek evaluasi progres latihan, nutrisi, atau pemulihan hari ini?
          Pilih quick chat di bawah atau langsung ketik pesanmu.
        </Text>
      </View>
    </View>
  );
}

export function AiChatMessageItem({
  message,
  onRespondProposal,
}: {
  message: AiChatMessageRecord;
  onRespondProposal: (messageId: string, decision: 'approved' | 'rejected') => void;
}) {
  if (message.role === 'user') {
    return (
      <View className="mt-3.5 flex-row justify-end">
        <View className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5">
          <Text className="text-sm leading-5 text-primary-foreground">{message.text}</Text>
        </View>
      </View>
    );
  }

  return (
    <View className="mt-3.5 flex-row gap-2.5">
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
            onRespond={(decision) => onRespondProposal(message.id, decision)}
          />
        ) : null}
      </View>
    </View>
  );
}
