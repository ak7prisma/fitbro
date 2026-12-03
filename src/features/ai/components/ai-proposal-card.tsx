import { CalendarClock, CircleCheck, CircleX, Dumbbell, Info, Moon } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { AiChatMessageRecord } from '@/core/store/seedData';
import { Tone } from '@/theme/tokens';

export function AiProposalCard({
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
