import { Check, Moon, Sun } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { PostureRoutineRecord } from '@/core/store/seedData';
import { cn } from '@/lib/utils';
import { Tone } from '@/theme/tokens';

type PostureChecklistCardProps = {
  routines: PostureRoutineRecord[];
  completedIds: string[];
  complaintNotes: string | null;
  isReadOnly: boolean;
  onToggleRoutine: (routineId: string) => void;
  onSaveComplaint: (note: string | null) => void;
};

export function PostureChecklistCard({
  routines,
  completedIds,
  complaintNotes,
  isReadOnly,
  onToggleRoutine,
  onSaveComplaint,
}: PostureChecklistCardProps) {
  const [noteDraft, setNoteDraft] = useState(complaintNotes ?? '');
  const [savedFeedback, setSavedFeedback] = useState(false);

  const morning = routines.filter((r) => r.timeOfDay === 'morning');
  const evening = routines.filter((r) => r.timeOfDay === 'evening');

  const renderGroup = (
    title: string,
    icon: 'morning' | 'evening',
    list: PostureRoutineRecord[]
  ) => (
    <View className="mt-3">
      <View className="flex-row items-center gap-1.5">
        {icon === 'morning' ? (
          <Sun size={14} color={Tone.calorie} strokeWidth={2} />
        ) : (
          <Moon size={14} color={Tone.recovery} strokeWidth={2} />
        )}
        <Text className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </Text>
      </View>

      <View className="mt-2 gap-2">
        {list.map((routine) => {
          const checked = completedIds.includes(routine.id);
          return (
            <Pressable
              key={routine.id}
              disabled={isReadOnly}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              accessibilityLabel={`${routine.movementName}, ${routine.targetLabel}`}
              onPress={() => onToggleRoutine(routine.id)}
              className={cn(
                'min-h-[46px] flex-row items-center justify-between gap-3 rounded-xl border px-3 py-2 active:opacity-80',
                checked ? 'border-posture/40 bg-posture/10' : 'border-border bg-secondary/35'
              )}>
              <View className="flex-1">
                <Text className="text-sm font-medium text-foreground">{routine.movementName}</Text>
                <Text className="text-2xs text-muted-foreground">{routine.targetLabel}</Text>
              </View>
              <View
                className={cn(
                  'h-7 w-7 items-center justify-center rounded-lg border',
                  checked ? 'border-posture bg-posture' : 'border-border bg-card'
                )}>
                {checked ? <Check size={14} color={Tone.background} strokeWidth={2.5} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <Card className="mt-4 p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-semibold text-foreground">Checklist Postur</Text>
        <Text className="text-xs text-muted-foreground">
          {completedIds.length} / {routines.length} selesai
        </Text>
      </View>

      {renderGroup('Rutin pagi', 'morning', morning)}
      {renderGroup('Rutin malam', 'evening', evening)}

      {!isReadOnly ? (
        <View className="mt-4 flex-row items-center gap-2">
          <Input
            value={noteDraft}
            onChangeText={(text) => {
              setNoteDraft(text);
              setSavedFeedback(false);
            }}
            placeholder="Keluhan postur (mis. leher kaku)"
            accessibilityLabel="Keluhan postur"
            className="flex-1"
          />
          <Button
            variant="secondary"
            size="default"
            label={savedFeedback ? 'Tersimpan' : 'Catat'}
            className="rounded-xl px-4"
            onPress={() => {
              onSaveComplaint(noteDraft.trim() || null);
              setSavedFeedback(true);
            }}
          />
        </View>
      ) : null}
    </Card>
  );
}
