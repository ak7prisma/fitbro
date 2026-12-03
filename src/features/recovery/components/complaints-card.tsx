import { Fragment } from 'react';
import { Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import type { ComplaintEntry } from '../recovery.sample';

export function ComplaintsCard({ items }: { items: ComplaintEntry[] }) {
  return (
    <Card className="mt-4 p-4">
      <Text className="text-base font-semibold text-foreground">Keluhan terbaru</Text>

      {items.length === 0 ? (
        <Text className="mt-2.5 text-xs leading-5 text-muted-foreground">
          Belum ada keluhan otot atau sendi yang dicatat dalam 7 hari terakhir.
        </Text>
      ) : (
        <View className="mt-3">
          {items.map((item, index) => (
            <Fragment key={item.id}>
              {index > 0 ? <Separator className="my-3 bg-border/80" /> : null}
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-foreground">{item.title}</Text>
                  <Text className="mt-0.5 text-xs text-muted-foreground">
                    {item.source} · {item.dateLabel}
                  </Text>
                </View>
                <View className="rounded-full border border-border bg-secondary/75 px-3 py-1">
                  <Text className="text-xs font-medium text-secondary-foreground">
                    {item.source}
                  </Text>
                </View>
              </View>
            </Fragment>
          ))}
        </View>
      )}
    </Card>
  );
}
